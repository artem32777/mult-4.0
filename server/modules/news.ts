import { and, desc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { db } from '../database'
import { news } from '../database/content'
import { examples } from '../mocks/news'

const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'Europe/Moscow' })

export async function publishedNews(limit?: number, article?: { id: number } | { slug: string, category: 'Новости' | 'Акции' }) {
	if (!process.env.DATABASE_URL) return examples.filter(item => !article || ('id' in article && article.id === item.id)).slice(0, limit).map(item => ({ ...item, href: '/news/' + item.id }))
	const items = await db.select().from(news)
		.where(and(eq(news.published, true), lte(news.publishAt, sql`now()`),
			or(isNull(news.expireAt), gt(news.expireAt, sql`now()`)),
			article && ('id' in article ? eq(news.id, article.id) : and(eq(news.slug, article.slug), eq(news.category, article.category)))))
		.orderBy(desc(news.publishAt), desc(news.id)).limit(limit ?? -1)
	return items.map(({ id, category, title, body, imageId, publishAt, slug }) => ({
		href: slug ? (category === 'Акции' ? '/akcii-' : '/novosti-') + slug : '/news/' + id,
		id, category, title, body, image: imageId ? '/api/media/' + imageId : '',
		date: date.format(publishAt).replace(/ г\.$/, ''),
	}))
}
