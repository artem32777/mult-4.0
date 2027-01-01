import { createError, defineEventHandler, getQuery } from 'h3'
import type { PageResponse } from '~~/types/Page/PageResponse.ts'
import { pageMocks } from '../../mocks/pages'

import { publishedNews } from '../../modules/news'
import { resolveSitePage, siteData } from '../../modules/site'

export default defineEventHandler(async (event): Promise<PageResponse> => {
	const path = getQuery(event).path
	const normalizedPath = typeof path === 'string'
		? path.replace(/\/+$/, '') || '/'
		: '/'
	const alias = /^\/(novosti|akcii)-([A-Za-z0-9_-]{1,200})$/.exec(normalizedPath)
	const detail = /^\/news\/([1-9]\d{0,8})$/.exec(normalizedPath)
	if (alias || detail) {
		const [item] = await publishedNews(1, alias
			? { category: alias[1] === 'akcii' ? 'Акции' : 'Новости', slug: alias[2]! }
			: { id: Number(detail![1]) })
		if (!item) throw createError({ statusCode: 404 })
		const { header, footer } = process.env.DATABASE_URL
			? await siteData()
			: {
					header: pageMocks['/']!.sections[0]!.content, footer: pageMocks['/']!.sections.at(-1)!.content,
				}
		return {
			head: { lang: 'ru', title: item.title, description: item.body.replace(/\s+/g, ' ').slice(0, 170), canonical: item.href, image: item.image || undefined },
			sections: [
				{ id: 'header', name: 'Header', content: header, settings: {} },
				{ id: 'article', name: 'TextSection', content: { title: item.title, text: item.body, image: item.image, date: item.date }, settings: {} },
				{ id: 'footer', name: 'Footer', content: footer, settings: {} },
			],
		}
	}
	if (process.env.DATABASE_URL) return resolveSitePage(normalizedPath)
	const page = pageMocks[normalizedPath]

	if (!Object.hasOwn(pageMocks, normalizedPath) || !page) {
		throw createError({
			statusCode: 404,
			statusMessage: 'Not Found',
			message: 'Страница не найдена',
		})
	}

	if (!page.sections.some(section => section.name === 'NewsPreview')) return page
	const posts = await publishedNews(10)
	return { ...page, sections: page.sections.map(section => section.name === 'NewsPreview'
		? { ...section, content: { ...section.content, posts } }
		: section) }
})
