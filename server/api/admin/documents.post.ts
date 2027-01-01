import { createError, defineEventHandler, getHeader, readMultipartFormData } from 'h3'
import { db } from '../../database'
import { files } from '../../database/site'
import { requireAccess } from '../../auth/access'

export default defineEventHandler(async event => {
	await requireAccess(event, 'content', 'write')
	const length = Number(getHeader(event, 'content-length'))
	if (!length || length > 20 * 1024 * 1024 + 16384) throw createError({ statusCode: 413 })
	const [file] = await readMultipartFormData(event) ?? []
	if (!file?.filename || !file.data.subarray(0, 5).equals(Buffer.from('%PDF-')) || !file.data.subarray(-2048).includes('%%EOF')) throw createError({ statusCode: 415 })
	const [saved] = await db.insert(files).values({ name: file.filename.slice(0, 200), data: file.data }).returning({ id: files.id })
	return { href: '/api/documents?id=' + saved!.id }
})
