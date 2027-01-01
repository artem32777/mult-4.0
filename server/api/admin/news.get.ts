import { defineEventHandler } from 'h3'
import { desc } from 'drizzle-orm'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { news } from '../../database/content'

export default defineEventHandler(async (event) => {
	await requireAccess(event, 'news', 'read')
	return db.select().from(news).orderBy(desc(news.publishAt), desc(news.id))
})
