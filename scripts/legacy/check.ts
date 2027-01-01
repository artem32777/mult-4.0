import { access } from 'node:fs/promises'
import { eq } from 'drizzle-orm'
import { db, pool } from '../../server/database'
import {
	entries,
	sourceRows,
	flats,
	attachments,
} from '../../server/database/site'
import { news } from '../../server/database/content'
import { entrySchemas, type Kind, type Data } from '../../shared/site'
import { validSection, localSection } from '../../server/modules/templates'

if (!process.env.DATABASE_URL) throw new Error('Specify DATABASE_URL')
const errors: string[] = []
const warnings = new Set<string>()
try {
	const [units, originals, records, links, articles, originalNews]
		= await Promise.all([
			db.select({ id: flats.id, image: flats.image }).from(flats),
			db
				.select({ id: sourceRows.sourceId })
				.from(sourceRows)
				.where(eq(sourceRows.kind, 'estate_premises')),
			db.select().from(entries),
			db.select().from(attachments),
			db.select({ slug: news.slug }).from(news),
			db
				.select({ data: sourceRows.data })
				.from(sourceRows)
				.where(eq(sourceRows.kind, 'news_elements')),
		])
	if (!originals.length) throw new Error('No legacy estate snapshot')
	const ids = new Set(units.map((u) => u.id))
	for (const unit of originals)
		if (!ids.has(unit.id)) errors.push('Missing unit ' + unit.id)
	const slugs = new Set(articles.map((a) => a.slug))
	for (const item of originalNews)
		if (item.data.slug && !slugs.has(item.data.slug))
			errors.push('Missing publication ' + item.data.slug)
	const nodes = new Set(
		records
			.filter((r) => r.kind === 'visual' && r.active)
			.map((r) => r.data.selector + '/' + r.data.node),
	)
	const media = new Set(links.map((l) => l.entryId + '/' + l.mediaId))
	const paths = new Set(units.map((u) => u.image).filter(Boolean))
	for (const row of records) {
		const key = row.kind + '/' + row.id
		const parsed = entrySchemas[row.kind as Kind]?.safeParse(row.data)
		if (!parsed?.success) {
			errors.push('Invalid entry ' + key)
			continue
		}
		if (row.kind === 'pages') {
			const page = row.data as Data<'pages'>
			if (row.key !== page.path) errors.push('Page path mismatch ' + key)
			for (const section of page.sections)
				if (!validSection(localSection(section)))
					errors.push('Invalid section ' + page.path + '#' + section.id)
		}
		if (row.kind === 'visual' && row.active) {
			const view = row.data as Data<'visual'>
			for (const mask of view.masks) {
				if (mask.unit && !ids.has(mask.target))
					errors.push('Unknown unit ' + mask.target)
				if (!mask.unit && !nodes.has(view.selector + '/' + mask.target))
					warnings.add(
						'No image for node ' + view.selector + '/' + mask.target,
					)
			}
		}
		const json = JSON.stringify(row.data)
		for (const [, id] of json.matchAll(/"\/api\/media\/([\da-f-]{36})"/gi)) {
			if (!media.has(row.id + '/' + id))
				errors.push('Missing media reference ' + key)
		}
		for (const [, path] of json.matchAll(/"(\/images\/[\w./-]+)"/g))
			if (path && !path.includes('..')) paths.add(path)
	}
	for (const path of paths)
		if (path.startsWith('/images/') && !path.includes('..')) {
			await access('public' + path).catch(() =>
				errors.push('Missing file ' + path),
			)
		}
	if (!records.some((r) => r.kind === 'pages' && r.key === '/' && r.active))
		errors.push('No published homepage')
	console.log({
		units: units.length,
		articles: articles.length,
		entries: records.length,
		warnings: warnings.size,
		errors: errors.length,
	})
	for (const warning of [...warnings].slice(0, 30)) console.warn(warning)
	if (errors.length) {
		console.error(errors.slice(0, 30))
		process.exitCode = 1
	}
} finally {
	await pool.end()
}
