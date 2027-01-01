import type { Data } from '../../shared/site'

type Row = { id: number, kind: string, data: Record<string, unknown> }

// Only published parents are supplied, so unpublished branches never expose their files.
export function documentCatalog(rows: Row[]) {
	const groups = rows.filter(r => r.kind === 'documentGroups')
	const categories = rows.filter(r => r.kind === 'documentCategories')
	const docs = rows.filter(r => r.kind === 'documents').map(r => r.data as Data<'documents'>)
	const category = (row: Row) => ({
		title: String(row.data.title),
		alias: String(row.data.alias || ''),
		items: docs.filter(d => d.categoryId === row.id),
	})
	const roots = categories.filter(c => !c.data.groupId).map(category)
	const loose = new Map<string, Data<'documents'>[]>()
	for (const doc of docs) {
		if (doc.categoryId) continue
		if (!loose.has(doc.group)) loose.set(doc.group, [])
		loose.get(doc.group)!.push(doc)
	}
	for (const [title, items] of loose) roots.push({ title, alias: '', items })
	return [
		...roots.filter(c => c.items.length).map(c => ({ ...c, categories: [] })),
		...groups.map(g => {
			const nested = categories.filter(c => c.data.groupId === g.id).map(category).filter(c => c.items.length)
			return { title: String(g.data.title), alias: '', categories: nested, items: nested.flatMap(c => c.items) }
		}).filter(g => g.items.length),
	]
}
