import { and, eq, inArray } from 'drizzle-orm'
import { createError } from 'h3'
import { db } from '../database'
import { entries } from '../database/site'
import { relations, parentFields, type Data, type Kind } from '../../shared/site'
import type { PageResponse } from '../../types/Page/PageResponse'
import { publishedNews } from './news'
import { documentCatalog } from './documents'
import { offers } from './estate'

export async function activeEntries(kinds?: Kind[]) {
	const requested: Kind[] = kinds ?? ['offices', 'menu', 'settings', 'documentGroups', 'documentCategories', 'documents', 'banks', 'finishes', 'socials']
	const include = new Set(requested)
	for (const kind of include) {
		const relation = relations[kind]
		if (relation) include.add(relation.parent)
	}
	const rows = await db.select({ id: entries.id, kind: entries.kind, data: entries.data }).from(entries)
		.where(and(eq(entries.active, true), inArray(entries.kind, [...include])))
		.orderBy(entries.position, entries.id)
	const byId = new Map(rows.map(row => [row.id, row]))
	return rows.filter(row => {
		const kind = row.kind as Kind
		if (!requested.includes(kind)) return false
		const rule = relations[kind]
		if (!rule || !row.data[rule.field]) return true
		const parent = byId.get(Number(row.data[rule.field]))
		if (parent?.kind !== rule.parent) return false
		Object.assign(row.data, parentFields(kind, parent.data))
		if (kind === 'finishes') row.data.planoplan = parent.data.planoplan
		if (kind === 'banks') row.data.bankUrl = parent.data.url
		return true
	})
}

export async function siteData() {
	const rows = await activeEntries()
	function all<K extends Kind>(kind: K) {
		return rows.filter(row => row.kind === kind).map(row => row.data as Data<K>)
	}
	const { logoSrc, phone, ...footer } = all('settings')[0] ?? { logoSrc: '', phone: '', logo: '', copyright: '', disclaimer: '' }
	const offices = all('offices')
	return {
		header: { logoSrc, phone, menuItems: all('menu') },
		footer, offices, socials: all('socials'), officePoints: offices.map(o => o.coords).filter(Boolean).join('~'),
		documents: documentCatalog(rows),
		banks: all('banks'), finishes: all('finishes'),
	}
}

export async function resolveSitePage(path: string): Promise<PageResponse> {
	const [row] = await db.select({ data: entries.data }).from(entries).where(and(eq(entries.kind, 'pages'), eq(entries.key, path), eq(entries.active, true)))
	if (!row) throw createError({ statusCode: 404, message: 'Страница не найдена' })
	const { head, sections } = row.data as Data<'pages'>
	const { header, footer, documents, banks, offices, socials, officePoints, finishes } = await siteData()
	const posts = sections.some(s => s.name === 'NewsPreview') ? await publishedNews(10) : []
	const collections = sections.some(s => s.name === 'ApartmentCollections')
	const units = collections ? await offers({ sort: 'price' }) : []
	const cards = collections ? await activeEntries(['flatBlocks']) : []
	const typicalFlats = cards.map(row => row.data as Data<'flatBlocks'>).filter(card => card.typical)
		.map(card => ({ ...card, typicalFeatures: card.features }))
	const flats = units.slice(0, 12).map(unit => ({
		title: unit.title, area: unit.area.toLocaleString('ru-RU') + ' м²', floor: String(unit.floor),
		price: unit.price.toLocaleString('ru-RU') + ' ₽', images: unit.image ? [unit.image] : [],
		features: unit.features, typicalFeatures: unit.features,
	}))
	const dynamic: Record<string, object> = {
		ApartmentCollections: { flats, typicalFlats },
		Header: header, Footer: footer, Documents: { documents }, Purchase: { banks }, Offices: { offices, socials, officePoints },
		Finishes: { finishes }, NewsPreview: { posts },
	}
	return { head, sections: sections.map(s => ({ ...s, content: { ...s.content, ...dynamic[s.name] } })) }
}
