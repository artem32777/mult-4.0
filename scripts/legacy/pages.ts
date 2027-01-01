import { legacyMenu } from './menu'
import type { Row } from './dump'
import { pageMocks } from '../../server/mocks/pages'
import { localSection, validSection } from '../../server/modules/templates'
import type { PageSection } from '../../types/Page/PageResponse'
import { entrySchemas } from '../../shared/site'

function plain(value?: string) {
	return (value || '')
		.replace(/<\/(?:p|li|h\d)>|<br\s*\/?>/gi, '\n')
		.replace(/<[^>]*>/g, ' ')
		.replace(/&nbsp;?/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&quot;/g, '"')
		.replace(/[^\S\n]+/g, ' ')
		.replace(/\n+/g, '\n')
		.trim()
}

export async function legacyPages(
	read: (name: string) => Row[],
	image: (id?: string) => Promise<string>,
) {
	const pages = read('pages').filter(
		(r) => r.site_id === '1' && r.active === '1',
	)
	const home = pages.find((r) => !r.slug)
	if (!home) throw new Error('No active home page for site 1')
	const components = read('page_components')
		.filter((r) => r.active === '1')
		.map((r) => ({
			page: r.page_id,
			id: r.id,
			type: r.component?.split('\\').at(-1),
			content: JSON.parse(r.data || '{}').content ?? {},
		}))
	const blocks = components.filter((c) => c.page === home.id)
	const first = (type: string) =>
		blocks.find((c) => c.type === type)?.content ?? {}
	const base = pageMocks['/']!
	const header = base.sections[0]!,
		footer = base.sections.at(-1)!
	const top = first('Header'),
		bottom = first('Footer')
	const settings = {
		phone: top.phone || header.content.phone,
		logoSrc:
      (await image(String(top.logoLight || 0))) || header.content.logoSrc,
		logo: (await image(String(bottom.logo || 0))) || footer.content.logo,
		copyright: plain(bottom.copyright) || footer.content.copyright,
		disclaimer: plain(bottom.text) || footer.content.disclaimer,
	}
	const menu = legacyMenu(read)
	const result = []
	for (const [path, page] of Object.entries(pageMocks)) {
		if (path.startsWith('/policy/') || path === '/about' || path === '/policy')
			continue
		const slug
			= path === '/news'
				? 'news-list'
				: path === '/search'
					? 'parametric-search'
					: path.slice(1)
		const original = pages.find((r) => r.slug === slug)
		const meta = JSON.parse(original?.meta || '{}') ?? {}
		const head = { ...page.head }
		if (meta.title) head.title = plain(meta.title)
		if (meta.description)
			head.description = plain(meta.description).slice(0, 500)
		if (meta.image_id)
			head.image = (await image(String(meta.image_id))) || head.image
		const sections = structuredClone(page.sections.map(localSection))
		if (path === '/')
			for (const section of sections) {
				const data = section.content
				const c = blocks.find((b) => b.content.alias === section.id)?.content
				if (section.name === 'Hero' && c?.complexName)
					data.title = plain(c.complexName)
				if (section.name === 'ProjectOverview' && c?.text)
					data.about = plain(c.text)
				if (section.name === 'ProjectIntro' && c?.title && c.text)
					data.story = {
						...(data.story as object),
						title: plain(c.title),
						text: plain(c.text),
					}
				if (section.name === 'NewsPreview' && c?.title)
					data.title = plain(c.title)
				if (section.name === 'ProjectGallery' && Array.isArray(c?.slider)) {
					const images = []
					for (const slide of c.slider) {
						const src = await image(String(slide.desktop || slide))
						if (src) images.push(src)
					}
					if (images.length) data.images = images
				}
				if (!validSection(section))
					throw new Error('Invalid imported section ' + section.id)
			}
		result.push({ path, head, sections })
	}
	for (const slug of ['about', 'policy', 'vr', 'instruction', 'karera']) {
		const source = slug === 'about' ? home : pages.find((p) => p.slug === slug)
		if (!source) continue
		const sections: PageSection[] = [localSection(header)]
		for (const block of components.filter((c) => c.page === source.id)) {
			const c = block.content
			const id = 'block-' + block.id
			if (
				['About', 'FirstScreen'].includes(block.type || '')
				&& (c.text || c.slogan)
			) {
				sections.push({
					id,
					name: 'TextSection',
					settings: {},
					content: {
						title: plain(c.title || c.complexName),
						text: plain(c.text || c.slogan),
					},
				})
			}
			if (
				block.type === 'Gallery'
				&& slug !== 'about'
				&& Array.isArray(c.slider)
			) {
				const images = []
				for (const s of c.slider) {
					const src = await image(String(s.desktop || s))
					if (src) images.push(src)
				}
				if (images.length)
					sections.push({
						id,
						name: 'ProjectGallery',
						settings: {},
						content: { images },
					})
			}
		}
		const meta = JSON.parse(source.meta || '{}') ?? {}
		const title
			= plain(meta.title) || String(sections[1]?.content.title || source.title)
		if (sections.length === 1)
			sections.push({
				id: 'title',
				name: 'TextSection',
				settings: {},
				content: { title, text: '' },
			})
		sections.push(localSection(footer))
		const head = {
			lang: 'ru',
			title,
			description: plain(meta.description).slice(0, 500),
		}
		result.push({ path: '/' + slug, head, sections })
		if (slug === 'policy')
			result.push({ path: '/policy/agreement', head, sections })
	}
	return {
		settings,
		menu: menu.length ? menu : (header.content.menuItems as unknown[]),
		pages: result.map((p) => entrySchemas.pages.parse(p)),
	}
}
