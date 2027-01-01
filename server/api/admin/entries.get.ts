import { defineEventHandler, getValidatedQuery } from 'h3'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { kinds, relations, parentFields } from '../../../shared/site'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { entries } from '../../database/site'
import { uniqueTemplates } from '../../modules/templates'

export default defineEventHandler(async event => {
	const { kind } = await getValidatedQuery(event, z.object({ kind: z.enum(kinds) }).parse)
	await requireAccess(event, kind === 'pages' ? 'pages' : 'content', 'read')
	const rows = await db.select().from(entries).where(eq(entries.kind, kind)).orderBy(entries.position, entries.id)
	const parent = relations[kind]?.parent
	const parents = parent
		? (await db.select().from(entries).where(eq(entries.kind, parent)).orderBy(entries.position, entries.id))
				.map(r => ({ id: r.id, title: String(r.data.title), logo: String(r.data.logo ?? '') }))
		: []
	const relation = relations[kind]
	if (relation) for (const row of rows) {
		const match = parents.find(p => p.id === row.data[relation.field])
		if (match) Object.assign(row.data, parentFields(kind, match))
	}
	return { rows, parents, templates: kind === 'pages' ? uniqueTemplates : [] }
})
