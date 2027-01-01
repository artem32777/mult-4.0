import { createError, defineEventHandler, getHeader, readMultipartFormData } from 'h3'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { media } from '../../database/content'
import { optimizeImage } from '../../modules/media'

export default defineEventHandler(async (event) => {
	await requireAccess(event, 'media', 'upload')
	const limit = 8 * 1024 * 1024
	const length = Number(getHeader(event, 'content-length'))
	if (!length || length > limit + 16384) throw createError({ statusCode: 413 })
	const parts = await readMultipartFormData(event)
	const file = parts?.[0]
	if (parts?.length !== 1 || !file?.filename || !file.data.length) throw createError({ statusCode: 400 })
	if (file.data.length > limit) throw createError({ statusCode: 413 })
	const image = await optimizeImage(file.data, file.filename.slice(0, 255)).catch(() => {
		throw createError({ statusCode: 415 })
	})
	const [item] = await db.insert(media).values(image).returning({ id: media.id })
	return item!
})
