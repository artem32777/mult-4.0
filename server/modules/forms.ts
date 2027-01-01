import { and, eq } from 'drizzle-orm'
import { createError, getRouterParam, type H3Event } from 'h3'
import { entries } from '../database/site'
import { db } from '../database'
import { entrySchemas } from '../../shared/site'

export async function activeForm(event: H3Event) {
	const slug = getRouterParam(event, 'slug') || ''
	const [form] = await db.select({ data: entries.data }).from(entries).where(and(eq(entries.kind, 'forms'), eq(entries.key, slug), eq(entries.active, true)))
	if (!form) throw createError({ statusCode: 404 })
	return entrySchemas.forms.parse(form.data)
}
