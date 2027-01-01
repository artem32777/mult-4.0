import type { Row } from './dump'
import { entrySchemas } from '../../shared/site'

export function albumVideos(videos: Row[], id: string) {
	return videos
		.filter((v) => v.album_id === id)
		.sort((a, b) => Number(a.priority) - Number(b.priority))
		.map((v) => v.url)
		.filter(Boolean)
}

export async function legacyBlocks(
	read: (name: string) => Row[],
	image: (id?: string) => Promise<string>,
) {
	const components = read('page_components')
	const home = read('pages').find(
		(r) => r.site_id === '1' && !r.slug && r.active === '1',
	)
	const block = components.find(
		(c) =>
			c.page_id === home?.id
			&& c.active === '1'
			&& c.component?.endsWith('\\BlockList')
			&& JSON.parse(c.data || '{}').content?.alias === 'kvartira',
	)
	const typical = new Set<string>(
		JSON.parse(block?.data || '{}').content?.flats?.map(String) ?? [],
	)
	const result = []
	for (const row of read('flat_blocks')) {
		const images = []
		for (const a of read('attachmentable').filter(
			(a) =>
				a.attachmentable_id === row.id
				&& a.attachmentable_type?.endsWith('\\FlatBlock'),
		)) {
			const src = await image(a.attachment_id)
			if (src) images.push(src)
		}
		const features: string[] = JSON.parse(row.features || '[]') ?? []
		const data = entrySchemas.flatBlocks.parse({
			title: row.title,
			area: row.area,
			floor: row.floor,
			price: row.price,
			planoplan: row.planoplan_code || '',
			images,
			typical: typical.has(row.id),
			features: [
				...new Set(
					features.map((s) => s.replace(/&nbsp;/g, ' ').trim()).filter(Boolean),
				),
			],
		})
		result.push({ row, data })
	}
	return result
}
