import { createError, defineEventHandler, getRouterParam, setResponseHeaders } from 'h3'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database'
import { media } from '../../database/content'

export default defineEventHandler(async (event) => {
	const id = z.string().uuid().safeParse(getRouterParam(event, 'id'))
	if (!id.success) throw createError({ statusCode: 404 })
	const [row] = await db.select({ data: media.data }).from(media).where(eq(media.id, id.data))
	if (!row) throw createError({ statusCode: 404 })
	setResponseHeaders(event, {
		'Content-Type': 'image/webp',
		'X-Content-Type-Options': 'nosniff',
		'Cache-Control': 'public, max-age=3600',
	})
	return row.data
})
