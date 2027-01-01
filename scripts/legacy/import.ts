import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { articleText, clean } from './article'
import sharp from 'sharp'
import { sql } from 'drizzle-orm'
import { db, pool } from '../../server/database'
import { entries, flats, buildings, sourceRows, attachments, files } from '../../server/database/site'
import { media, news } from '../../server/database/content'
import { entrySchemas, flatSchema, type Kind } from '../../shared/site'
import { optimizeImage } from '../../server/modules/media'
import { restoreDirectories } from './content-directories'
import { legacyPages } from './pages'
import { visualTargets } from './visual'
import { albumVideos, legacyBlocks } from './blocks'
import { readDump, type Row } from './dump'

const [dump, root] = process.argv.slice(2)
if (!dump || !root || !process.env.DATABASE_URL)
	throw new Error('Specify DATABASE_URL, SQL dump and storage/app/public directory')
const read = readDump(dump)
const byId = (name: string) => new Map(read(name).map((row) => [row.id, row]))
const refs = byId('attachments')
const active = (r?: Row) => r?.active === '1'
const enabled = (r: Row) => r.active !== '0'
const date = (v: string) => new Date(v.replace(' ', 'T') + 'Z')
const skipped: string[] = []
const stored = new Map<string, string>()
const sources = [
	'estate_buildings',
	'estate_floors',
	'estate_sections',
	'estate_complexes',
	'estate_premises',
	'estate_premises_types',
	'estate_premises_type_groups',
	'estate_premises_statuses',
	'estate_premises_features',
	'estate_premises_features_reference',
	'estate_visual_selectors',
	'estate_visual_step_elements',
	'estate_visual_step_element_angles',
	'estate_visual_step_element_angle_masks',
	'estate_visual_step_element_angle_pointers',
	'estate_completions',
	'estate_completion_stages',
	'estate_cities',
	'estate_districts',
	'estate_subway_lines',
	'estate_subway_stations',
	'estate_premises_plan_types',
	'finishing_groups',
	'finishing_photos',
	'finishing_elements',
	'flat_blocks',
	'forms',
	'form_fields',
	'menu',
	'menu_items',
	'pages',
	'page_components',
	'page_sections',
	'page_component_routes',
	'sites',
	'languages',
	'translations',
	'progress_albums',
	'progress_album_videos',
	'progress_groups',
	'progress_cameras',
	'news_elements',
	'news_categories',
	'documents_groups',
	'documents_categories',
	'documents_elements',
	'contacts_offices',
	'contacts_social_links',
	'mortgage_banks',
	'mortgage_programs',
	'attachments',
	'attachmentable',
]
async function bytes(file: Row) {
	if (!/^(?:[\w-]+\/)*$/.test(file.path!) || !/^\w+$/.test(file.name!) || !/^\w+$/.test(file.extension!))
		throw new Error('Invalid attachment path')
	return readFile(resolve(root!, file.path!, file.name + '.' + file.extension))
}
try {
	await db.transaction(async (tx) => {
		await tx.execute(sql`select pg_advisory_xact_lock(445410)`)
		for (const table of [entries, flats, buildings, sourceRows, news, media]) {
			if (
				(
					await tx
						.select({ id: sql`1` })
						.from(table)
						.limit(1)
				).length
			)
				throw new Error('Import target must be an empty migrated content database')
		}
		for (const kind of sources) {
			const rows = read(kind)
			for (let i = 0; i < rows.length; i += 200)
				await tx.insert(sourceRows).values(rows.slice(i, i + 200).map((data) => ({ kind, sourceId: data.id, data })))
		}
		async function image(id?: string, requireMedia = false) {
			if (!id || id === '0') return ''
			const cached = stored.get(id)
			if (cached !== undefined && (!requireMedia || cached.startsWith('/api/media/'))) return cached
			const file = refs.get(id)
			if (!file) return ''
			const existing = '/images/home/' + id + '.' + file.extension
			if (
				!requireMedia && ['svg', 'png', 'jpg', 'jpeg'].includes(file.extension!)
				&& (await readFile('public' + existing).then(
					() => true,
					() => false,
				))
			) {
				stored.set(id, existing)
				return existing
			}
			const optimized = await bytes(file)
				.then((buf) => optimizeImage(buf, file.original_name!))
				.catch(() => null)
			if (!optimized) {
				if (file.extension !== 'svg') skipped.push('image ' + id)
				stored.set(id, '')
				return ''
			}
			const [saved] = await tx.insert(media).values(optimized).returning({ id: media.id })
			const path = '/api/media/' + saved!.id
			stored.set(id, path)
			return path
		}
		async function entry(kind: Kind, data: unknown, row?: Row, position = 500) {
			const result = entrySchemas[kind].safeParse(data)
			if (!result.success) {
				skipped.push(kind + ' ' + row?.id + ' ' + result.error.issues.map((i) => i.path.join('.')).join(','))
				return
			}
			const [saved] = await tx
				.insert(entries)
				.values({
					kind,
					key:
						'path' in result.data
							? result.data.path
							: 'slug' in result.data && typeof result.data.slug === 'string'
								? result.data.slug
								: 'locale' in result.data
									? result.data.locale + ':' + result.data.name
									: kind === 'settings'
										? 'site'
										: null,
					data: result.data,
					active: !row || enabled(row),
					position,
				})
				.returning({ id: entries.id })
			const ids = new Set([...JSON.stringify(data).matchAll(/"\/api\/media\/([\da-f-]{36})"/g)].map((m) => m[1]!))
			for (const mediaId of ids) await tx.insert(attachments).values({ mediaId, entryId: saved!.id })
		}
		const complex = byId('estate_complexes'),
			floor = byId('estate_floors'),
			section = byId('estate_sections'),
			features = byId('estate_premises_features'),
			types = byId('estate_premises_types'),
			statuses = byId('estate_premises_statuses')
		for (const b of read('estate_buildings')) {
			const parent = complex.get(b.complex_id!)
			await tx
				.insert(buildings)
				.values({
					id: +b.id,
					title: 'Корпус ' + b.title,
					complex: parent?.title || 'ЖК',
					active: active(b) && active(parent),
				})
		}
		const links = read('estate_premises_features_reference')
		for (const p of read('estate_premises')) {
			const f = floor.get(p.floor_id!),
				s = section.get(p.section_id!),
				t = types.get(p.type_id!),
				state = statuses.get(p.status_id!)
			if (!f) throw new Error('Missing floor ' + p.id)
			const status
				= !active(p) || !active(f) || (s && !active(s))
					? 'hidden'
					: state?.code === 'RESERVED'
						? 'reserved'
						: state?.title === 'Продано'
							? 'sold'
							: state?.title?.startsWith('Свободно') && state.hide_price === '0'
								? 'available'
								: 'hidden'
			const type = ({ 1: 'flat', 2: 'commercial', 3: 'parking', 4: 'storage' } as Record<string, string>)[
				t?.group_id ?? ''
			]
			const plan = await image(p.image_plan_id || p.image_list_id)
			const unit = flatSchema.parse({
				id: p.id,
				number: p.number,
				type,
				externalId: p.external_id,
				buildingId: Number(f.building_id),
				section: s?.title ?? '',
				floor: Number(f.number),
				rooms: Number(p.rooms),
				title: t?.title || p.title || 'Помещение',
				image: plan,
				price: Number(p.price_total),
				area: Number(p.area_total),
				livingArea: Number(p.area_living || 0),
				kitchenArea: Number(p.area_kitchen || 0),
				planoplan: p.planoplan_code || '',
				compassAngle: Number(p.compass_angle || 0),
				status,
				features: links
					.filter((l) => l.premises_id === p.id)
					.map((l) => features.get(l.feature_id!))
					.filter(active)
					.map((a) => a!.title),
			})
			await tx.insert(flats).values({ ...unit, cover: plan.startsWith('/api/media/') ? plan.slice(11) : null })
		}
		for (const name of ['0010_estate_directories', '0012_legacy_units']) {
			const directories = await readFile(new URL('../../server/database/migrations/' + name + '.sql', import.meta.url), 'utf8')
			for (const statement of directories.split('--> statement-breakpoint')) await tx.execute(sql.raw(statement))
		}
		console.log('Premises', read('estate_premises').length)
		for (const item of read('news_elements')) {
			const group = byId('news_categories').get(item.category_id!)
			const src = await image(item.preview_image, true) || await image(item.body_image, true)
			await tx
				.insert(news)
				.values({
					title: clean(item.title),
					slug: item.slug || null,
					expireAt: item.active_date_finish ? date(item.active_date_finish) : null,
					body: articleText(item.body) || articleText(item.preview) || clean(item.title),
					category: group?.is_promotion === '1' || group?.slug === 'akcii' ? 'Акции' : 'Новости',
					published: active(item) && active(group),
					publishAt: date((item.active_date_start || item.publish_date_start || item.publish_date || item.created_at)!),
					imageId: src.startsWith('/api/media/') ? src.slice(11) : null,
				})
		}
		for (const row of read('contacts_offices')) {
			const coords = JSON.parse(row.coords || '[]')
				.reverse()
				.join(',')
			await entry(
				'offices',
				{
					title: clean(row.title),
					address: [row.region, row.city, row.street].filter(Boolean).join(', '),
					phone: row.phone,
					email: row.email,
					coords: coords === '0,0' ? '' : coords,
					route: row.route_link,
					schedule: JSON.parse(row.schedule || '[]'),
				},
				row,
				+row.priority!,
			)
		}
		for (const row of read('contacts_social_links'))
			await entry('socials', { name: row.title, href: row.link, image: await image(row.icon_id) }, row, +row.priority!)
		for (const row of read('mortgage_programs')) {
			const bank = byId('mortgage_banks').get(row.bank_id!)
			if (bank && active(bank))
				await entry(
					'banks',
					{
						name: bank.title,
						logo: await image(bank.logo_id),
						minTerm: +row.min_time!,
						maxTerm: +row.max_time!,
						minDeposit: +row.min_payment_percent!,
						maxDeposit: +row.max_payment_percent!,
						rate: +row.rate!,
						program: row.title,
					},
					row,
					+row.priority!,
				)
		}
		for (const row of read('finishing_photos')) {
			const group = byId('finishing_groups').get(row.group_id!)
			if (group && active(group))
				await entry(
					'finishes',
					{
						name: group.title,
						image: await image(row.image_id),
						points: read('finishing_elements')
							.filter((p) => active(p) && p.photo_id === row.id)
							.map((p) => ({ x: +p.coord_x!, y: +p.coord_y!, title: p.title })),
					},
					row,
				)
		}
		for (const row of read('progress_cameras'))
			await entry(
				'cameras',
				{ title: row.title, url: row.url, image: (await image(row.cover_image)) || '/images/progress-online-01.jpg' },
				row,
			)
		for (const row of read('progress_albums').sort((a, b) => b.publish_date!.localeCompare(a.publish_date!))) {
			const photos = []
			for (const link of read('attachmentable').filter(
				(a) => a.attachmentable_id === row.id && a.attachmentable_type?.endsWith('\\Album'),
			))
				photos.push(await image(link.attachment_id))
			await entry(
				'albums',
				{
					title: row.title,
					year: row.publish_date!.slice(0, 4),
					building: byId('progress_groups').get(row.group_id!)?.title,
					photos: photos.filter(Boolean),
					videos: albumVideos(read('progress_album_videos'), row.id),
				},
				row,
			)
		}
		for (const row of read('documents_elements')) {
			const file = refs.get(row.attachment_id!)
			const category = byId('documents_categories').get(row.category_id!)
			if (!file || !category || !active(category)) continue
			let href = '/images/home/' + file.id + '.' + file.extension
			if (
				!(await readFile('public' + href).then(
					() => true,
					() => false,
				))
			) {
				const data = await bytes(file)
				const [doc] = await tx.insert(files).values({ data, name: file.original_name! }).returning({ id: files.id })
				href = '/api/documents?id=' + doc!.id
			}
			await entry(
				'documents',
				{ group: category.title, title: row.title, date: (row.publish_date || row.created_at)!.slice(0, 10), href },
				row,
				+row.priority!,
			)
		}
		for (const form of read('forms')) {
			const fields = read('form_fields')
				.filter((r) => r.form_id === form.id && active(r))
				.sort((a, b) => +a.priority! - +b.priority!)
				.map((row) => {
					const type = row.type!.split('\\').at(-1)!.replace('Field', '').toLowerCase()
					return {
						key: 'field_' + row.id,
						type: type === 'additional' ? 'text' : type,
						title: clean(row.title) || 'Дополнительно',
						required: !!JSON.parse(row.params || '{}').attributes?.required,
					}
				})
			if (fields.length) await entry('forms', { title: form.title, slug: 'form-' + form.id, fields }, form)
			else console.log('No active fields in source form', form.id)
		}
		for (const row of read('translations')) {
			const name = [row.model!.split('\\').at(-1), row.model_id, row.field].join('.')
			await entry(
				'translations',
				{ name, locale: byId('languages').get(row.lang_id!)?.locale, value: row.value || row.value_text },
				row,
			)
		}
		const elements = byId('estate_visual_step_elements'),
			selectors = byId('estate_visual_selectors')
		const masks = read('estate_visual_step_element_angle_masks')
		const target = visualTargets(read('estate_visual_step_elements'))
		for (const angle of read('estate_visual_step_element_angles')) {
			const node = elements.get(angle.element_id!)
			const file = refs.get(angle.image_id!)
			if (!node || !file || !active(selectors.get(node.selector_id!))) continue
			const buf = await bytes(file).catch(() => null)
			if (!buf) {
				skipped.push('visual ' + angle.id)
				continue
			}
			const size = await sharp(buf).metadata()
			let path = await image(angle.image_id)
			if (!path && file.extension === 'svg') {
				const png = await sharp(buf).png().toBuffer()
				const [r] = await tx
					.insert(media)
					.values(await optimizeImage(png, 'visual-' + angle.id + '.png'))
					.returning({ id: media.id })
				path = '/api/media/' + r!.id
				stored.set(file.id, path)
			}
			await entry(
				'visual',
				{
					selector: node.selector_id,
					node: node.id,
					parent: node.parent_id === '0' ? '' : node.parent_id,
					image: path,
					pointers: read('estate_visual_step_element_angle_pointers').filter(p => p.angle_id === angle.id).map(p => {
						const [x, y] = JSON.parse(p.position!)
						const meta = JSON.parse(p.data!)
						return { x, y, size: Number(p.size), title: meta.text || 'Панорама', planoplan: meta.uid || '' }
					}),
					width: size.width,
					height: size.height,
					title: node.title || angle.title || 'Ракурс ' + angle.id,
					masks: masks
						.filter((m) => m.angle_id === angle.id && m.type && m.coords)
						.map((m) => ({
							title: m.type === 'premises' ? '№ ' + m.estate_premises_id : elements.get(m.element_id!)?.title || m.type,
							target: m.type === 'premises' ? m.estate_premises_id : target(node.id, m.element_id!),
							unit: m.type === 'premises',
							path: m.coords,
						})),
				},
				angle,
			)
		}
		const site = await legacyPages(read, image)
		for (const { row, data } of await legacyBlocks(read, image)) await entry('flatBlocks', data, row, Number(row.priority))
		await entry('settings', site.settings)
		for (const [i, item] of site.menu.entries()) await entry('menu', item, undefined, i)
		await restoreDirectories(tx)
		for (const page of site.pages) await entry('pages', page)
		console.log(
			'Imported',
			sources.length,
			'source tables;',
			stored.size,
			'referenced assets;',
			skipped.length,
			'warnings',
			skipped.slice(0, 30),
		)
	})
} finally {
	await pool.end()
}
