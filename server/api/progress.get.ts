import { defineEventHandler } from 'h3'
import { activeEntries } from '../modules/site'
import { progress } from '../mocks/progress'
import type { Data } from '../../shared/site'

export default defineEventHandler(async () => {
	if (!process.env.DATABASE_URL) return { albums: progress.albums.map(a => ({ ...a, videos: [] as string[], description: '', comment: '', publishDate: '' })), cameras: progress.cameras.map(c => ({ ...c, url: '', description: '' })) }
	const rows = await activeEntries(['albums', 'cameras'])
	return {
		albums: rows.filter(r => r.kind === 'albums').map(r => r.data as Data<'albums'>)
			.filter(a => !a.publishDate || a.publishDate <= new Date().toISOString().slice(0, 10)),
		cameras: rows.filter(r => r.kind === 'cameras').map(r => r.data as Data<'cameras'>),
	}
})
