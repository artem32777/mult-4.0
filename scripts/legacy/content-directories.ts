import { and, eq, inArray, sql } from 'drizzle-orm'
import { news } from '../../server/database/content'
import { articleText, clean } from './article'
import type { db } from '../../server/database'
import { attachments, entries, sourceRows } from '../../server/database/site'
import { entrySchemas } from '../../shared/site'
import type { Row } from './dump'
import { legacyMenu } from './menu'

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
const plain = (s?: string) => (s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

export async function restoreDirectories(tx: Tx) {
	await tx.execute(sql`select pg_advisory_xact_lock(445412)`)
	const source = await tx.select().from(sourceRows).where(inArray(sourceRows.kind,
		['news_elements', 'estate_visual_step_element_angle_pointers', 'estate_visual_step_element_angles', 'estate_visual_step_element_angle_masks', 'finishing_groups', 'progress_groups', 'progress_albums', 'progress_cameras', 'mortgage_banks', 'mortgage_programs', 'documents_groups', 'documents_categories', 'documents_elements', 'menu_items', 'pages', 'page_components']))
	const read = (kind: string) => source.filter(r => r.kind === kind).map(r => r.data as Row)
	let articles = 0
	for (const item of read('news_elements')) {
		if (!item.slug) continue
		const old = clean(item.body) || clean(item.preview)
		const body = articleText(item.body) || articleText(item.preview)
		if (!body || body === old) continue
		const changed = await tx.update(news).set({ body, version: sql`${news.version} + 1` })
			.where(and(eq(news.slug, item.slug), eq(news.body, old), eq(news.title, clean(item.title)))).returning({ id: news.id })
		articles += changed.length
	}
	const menu = legacyMenu(read)
	const saved = await tx.select().from(entries).where(inArray(entries.kind, ['visual', 'menu', 'documents', 'albums', 'finishes', 'banks', 'cameras'])).for('update')
	let pointerCount = 0
	const angles = read('estate_visual_step_element_angles')
	const masks = read('estate_visual_step_element_angle_masks')
	const labels = read('estate_visual_step_element_angle_pointers')
	for (const view of saved.filter(r => r.kind === 'visual' && r.version === 1 && !('pointers' in r.data))) {
		const data = entrySchemas.visual.parse(view.data)
		const candidates = angles.filter(a => a.element_id === data.node)
		const match = candidates.find(a => data.image.startsWith('/images/home/' + a.image_id + '.'))
			?? candidates.find(a => masks.some(m => m.angle_id === a.id && m.coords === data.masks[0]?.path))
		if (!match) continue
		const pointers = labels.filter(p => p.angle_id === match.id).map(p => {
			const [x, y] = JSON.parse(p.position!)
			const meta = JSON.parse(p.data!)
			return { x, y, size: Number(p.size), title: meta.text || 'Панорама', planoplan: meta.uid || '' }
		})
		if (pointers.length) {
			await tx.update(entries).set({ data: entrySchemas.visual.parse({ ...data, pointers }), version: 2 }).where(eq(entries.id, view.id))
			pointerCount += pointers.length
		}
	}
	let restored = 0
	for (const row of saved.filter(r => r.kind === 'menu' && r.version === 1 && !('children' in r.data))) {
		const match = menu.find(item => item.label === row.data.label && item.href === row.data.href)
		if (!match) continue
		await tx.update(entries).set({ data: match, version: 2 }).where(eq(entries.id, row.id))
		restored++
	}
	async function directory(kind: 'documentGroups' | 'documentCategories' | 'lenders' | 'finishGroups' | 'progressGroups', row: Row, data: Record<string, unknown>) {
		const key = 'legacy-' + row.id
		const [created] = await tx.insert(entries).values({
			kind, key, data: entrySchemas[kind].parse(data), position: Number(row.priority || 500), active: row.active === '1',
		}).onConflictDoNothing().returning()
		if (created) {
			const logo = String(created.data.logo ?? '')
			if (logo.startsWith('/api/media/')) await tx.insert(attachments).values({ mediaId: logo.slice(11), entryId: created.id })
			return created.id
		}
		const [old] = await tx.select().from(entries).where(and(eq(entries.kind, kind), eq(entries.key, key)))
		return old!.id
	}
	const groups = new Map<string, number>()
	for (const g of read('documents_groups')) groups.set(g.id, await directory('documentGroups', g, { title: plain(g.title) }))
	const categories = new Map<string, number>()
	for (const c of read('documents_categories')) categories.set(c.id, await directory('documentCategories', c, {
		title: plain(c.title), alias: c.slug, groupId: groups.get(c.group_id!) ?? null,
	}))
	let linked = 0
	for (const doc of saved.filter(r => r.kind === 'documents' && r.version === 1 && !r.data.categoryId)) {
		const original = read('documents_elements').filter(el => el.title === doc.data.title
			&& (el.publish_date || el.created_at)?.slice(0, 10) === doc.data.date
			&& read('documents_categories').some(c => c.id === el.category_id && c.title === doc.data.group))
		if (original.length !== 1) continue
		const item = original[0]!
		const data = entrySchemas.documents.parse({ ...doc.data, title: plain(item.title), group: plain(String(doc.data.group)),
			categoryId: categories.get(item.category_id!), author: plain(item.author) })
		await tx.update(entries).set({ data, version: 2 }).where(eq(entries.id, doc.id))
		linked++
	}
	const progress = new Map<string, number>()
	const finishes = new Map<string, number>()
	const lenders = new Map<string, number>()
	for (const group of read('progress_groups')) progress.set(group.id, await directory('progressGroups', group, { title: group.title }))
	for (const group of read('finishing_groups')) finishes.set(group.title!, await directory('finishGroups', group, { title: group.title, planoplan: group.planoplan_code }))
	for (const bank of read('mortgage_banks')) {
		const program = saved.find(s => s.kind === 'banks' && s.data.name === bank.title)
		lenders.set(bank.id, await directory('lenders', bank, {
			title: bank.title, description: plain(bank.description), url: bank.link || '', logo: program?.data.logo || '',
		}))
	}
	let enriched = 0
	for (const row of saved.filter(r => r.version === 1 || (r.kind === 'albums' && !('progressGroupId' in r.data)))) {
		const data = row.data
		let extra
		if (row.kind === 'albums' || row.kind === 'cameras') {
			const album = row.kind === 'albums'
			const matches = read(album ? 'progress_albums' : 'progress_cameras').filter(s => s.title === data.title && (!album || s.publish_date?.slice(0, 4) === data.year))
			if (matches.length !== 1) continue
			const src = matches[0]!
			if (album && read('progress_groups').find(g => g.id === src.group_id)?.title !== data.building) continue
			extra = { progressGroupId: progress.get(src.group_id!), description: plain(src.description),
				comment: plain(src.comment), publishDate: src.publish_date?.slice(0, 10) }
		} else if (row.kind === 'finishes') {
			if (!finishes.has(String(data.name))) continue
			extra = { finishGroupId: finishes.get(String(data.name)) }
		} else if (row.kind === 'banks') {
			const bank = read('mortgage_banks').find(s => s.title === data.name)
			const src = read('mortgage_programs').find(s => s.bank_id === bank?.id && s.title === data.program && Number(s.rate) === data.rate)
			if (!bank || !src) continue
			extra = { lenderId: lenders.get(bank.id), comment: plain(src.comment), description: plain(src.description) }
		} else continue
		const next = entrySchemas[row.kind].parse({ ...data, ...extra })
		await tx.update(entries).set({ data: next, version: row.version + 1 }).where(eq(entries.id, row.id))
		enriched++
	}
	return { articles, pointerCount, enriched, restored, linked, groups: groups.size, categories: categories.size }
}
