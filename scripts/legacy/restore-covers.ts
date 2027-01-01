import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { and, eq, isNull } from 'drizzle-orm'
import { db, pool } from '../../server/database'
import { sourceRows } from '../../server/database/site'
import { news, media } from '../../server/database/content'
import { optimizeImage } from '../../server/modules/media'

const root = process.argv[2]
if (!root || !process.env.DATABASE_URL) throw new Error('Specify DATABASE_URL and storage/app/public')
try {
	await db.transaction(async (tx) => {
		const original = await tx.select().from(sourceRows).where(eq(sourceRows.kind, 'news_elements'))
		const files = new Map(
			(await tx.select().from(sourceRows).where(eq(sourceRows.kind, 'attachments'))).map((row) => [
				row.sourceId,
				row.data,
			]),
		)
		const articles = await tx
			.select()
			.from(news)
			.where(and(isNull(news.imageId), eq(news.version, 1)))
			.for('update')
		let count = 0
		for (const item of articles) {
			const source = original.find((row) => row.data.slug === item.slug)?.data
			if (!source) continue
			for (const id of [source.preview_image, source.body_image]) {
				const f = id && files.get(id)
				if (
					!f
					|| !/^(?:[\w-]+\/)*$/.test(f.path!)
					|| !/^\w+$/.test(f.name!)
					|| !/^jpe?g$|^png$|^webp$/i.test(f.extension!)
				)
					continue
				const input = await readFile(resolve(root, f.path!, f.name + '.' + f.extension)).catch(() => null)
				if (!input) continue
				const [image] = await tx
					.insert(media)
					.values(await optimizeImage(input, f.original_name!))
					.returning({ id: media.id })
				await tx.update(news).set({ imageId: image!.id, version: 2 }).where(eq(news.id, item.id))
				count++
				break
			}
		}
		console.log('Restored news covers', count)
	})
} finally {
	await pool.end()
}
