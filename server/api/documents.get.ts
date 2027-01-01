import { and, eq, sql } from 'drizzle-orm'
import { createError, defineEventHandler, getValidatedQuery, setResponseHeaders } from 'h3'
import { z } from 'zod'
import { db } from '../database'
import { documentCatalog } from '../modules/documents'
import { activeEntries } from '../modules/site'
import { entries, files } from '../database/site'

export default defineEventHandler(async event => {
	const { id } = await getValidatedQuery(event, z.object({ id: z.string().uuid() }).parse)
	const catalog = documentCatalog(await activeEntries(['documentGroups', 'documentCategories', 'documents']))
	if (!catalog.some(group => group.items.some(item => item.href === '/api/documents?id=' + id))) throw createError({ statusCode: 404 })
	const [doc] = await db.select({ name: files.name, data: files.data }).from(files)
		.innerJoin(entries, sql`${entries.data}->>'href' = '/api/documents?id=' || ${files.id}::text`)
		.where(and(eq(files.id, id), eq(entries.kind, 'documents'), eq(entries.active, true))).limit(1)
	if (!doc) throw createError({ statusCode: 404 })
	setResponseHeaders(event, { 'Content-Type': doc.data.subarray(0, 5).equals(Buffer.from('%PDF-')) ? 'application/pdf' : 'application/octet-stream', 'Content-Disposition': 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(doc.name).replaceAll('\'', '%27'), 'X-Content-Type-Options': 'nosniff' })
	return doc.data
})
