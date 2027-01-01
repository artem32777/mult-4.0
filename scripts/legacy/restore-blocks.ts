import { access } from 'node:fs/promises'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { db, pool } from '../../server/database'
import { entries, sourceRows } from '../../server/database/site'
import { albumVideos, legacyBlocks } from './blocks'
import type { Row } from './dump'
import { entrySchemas } from '../../shared/site'

if (!process.env.DATABASE_URL) throw new Error('Specify DATABASE_URL')
try {
	await db.transaction(async (tx) => {
		await tx.execute(sql`select pg_advisory_xact_lock(445410)`)
		const sources = await tx
			.select()
			.from(sourceRows)
			.where(
				inArray(sourceRows.kind, [
					'flat_blocks',
					'pages',
					'page_components',
					'attachmentable',
					'attachments',
					'progress_albums',
					'progress_album_videos',
					'progress_groups',
				]),
			)
		const read = (kind: string) =>
			sources.filter((s) => s.kind === kind).map((s) => s.data as Row)
		const [present] = await tx
			.select({ id: entries.id })
			.from(entries)
			.where(eq(entries.kind, 'flatBlocks'))
			.limit(1)
		if (!present) {
			const blocks = await legacyBlocks(read, async (id) => {
				const ref = read('attachments').find((r) => r.id === id)
				if (
					!ref
					|| !/^\d+$/.test(ref.id)
					|| !['png', 'jpg', 'jpeg', 'webp'].includes(ref.extension!)
				)
					throw new Error('Unknown plan ' + id)
				const src = '/images/home/' + id + '.' + ref.extension
				await access('public' + src)
				return src
			})
			for (const { row, data } of blocks)
				await tx
					.insert(entries)
					.values({
						kind: 'flatBlocks',
						data,
						position: Number(row.priority),
						active: row.active === '1',
					})
			console.log('Restored cards', blocks.length)
		}
		const albums = await tx
			.select()
			.from(entries)
			.where(and(eq(entries.kind, 'albums'), eq(entries.version, 1)))
			.for('update')
		for (const album of albums) {
			const data = entrySchemas.albums.parse(album.data)
			if (data.videos.length) continue
			const matches = read('progress_albums').filter(
				(r) =>
					r.title === data.title
					&& r.publish_date?.startsWith(data.year)
					&& read('progress_groups').some(
						(g) => g.id === r.group_id && g.title === data.building,
					),
			)
			if (matches.length !== 1) continue
			const videos = albumVideos(read('progress_album_videos'), matches[0]!.id)
			if (!videos.length) continue
			await tx
				.update(entries)
				.set({
					data: entrySchemas.albums.parse({ ...data, videos }),
					version: 2,
				})
				.where(eq(entries.id, album.id))
			console.log('Restored video links', videos.length)
		}
	})
} finally {
	await pool.end()
}
