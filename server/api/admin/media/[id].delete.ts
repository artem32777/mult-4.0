import { eq } from 'drizzle-orm'
import { createError, defineEventHandler, getValidatedRouterParams } from 'h3'
import { z } from 'zod'
import { requireAccess } from '../../../auth/access'
import { db } from '../../../database'
import { media } from '../../../database/content'
import { handleMediaConflict } from '../../../modules/media'

export default defineEventHandler(async (event) => {
	await requireAccess(event, 'media', 'delete')
	const { id } = await getValidatedRouterParams(event, z.object({ id: z.string().uuid() }).parse)
	const rows = await db.delete(media).where(eq(media.id, id)).returning({ id: media.id }).catch(handleMediaConflict)
	if (!rows.length) throw createError({ statusCode: 404 })
	return rows[0]
})
