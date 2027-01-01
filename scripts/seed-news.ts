import { readFile } from 'node:fs/promises'
import { db, pool } from '../server/database'
import { media, news } from '../server/database/content'
import { optimizeImage } from '../server/modules/media'
import { examples } from '../server/mocks/news'

try {
	await db.transaction(async (tx) => {
		if ((await tx.select({ id: news.id }).from(news).limit(1)).length) return
		for (const [i, item] of examples.entries()) {
			const image = await optimizeImage(await readFile('public' + item.image), item.image.slice(8))
			const [cover] = await tx.insert(media).values(image).returning({ id: media.id })
			await tx.insert(news).values({
				category: item.category, title: item.title, body: item.body, imageId: cover!.id,
				publishAt: new Date(Date.UTC(2026, 8, 28 - 3 * i, 9)), published: true,
			})
		}
	})
} finally {
	await pool.end()
}
