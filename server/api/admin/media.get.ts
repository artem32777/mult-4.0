import { desc, sql } from 'drizzle-orm'
import { defineEventHandler } from 'h3'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { media, news } from '../../database/content'
import { attachments, flats } from '../../database/site'

export default defineEventHandler(async (event) => {
	await requireAccess(event, 'media', 'read')
	return db.select({
		id: media.id, name: media.name, size: media.size, width: media.width, height: media.height,
		used: sql<number>`((select count(*) from ${news} where ${news.imageId}="media"."id") +
			(select count(*) from ${attachments} where ${attachments.mediaId}="media"."id") +
			(select count(*) from ${flats} where ${flats.cover}="media"."id"))::int`,
	}).from(media).orderBy(desc(media.createdAt))
})
