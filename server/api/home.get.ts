import { defineEventHandler } from 'h3'
import home from '../mocks/home.json'
import banks from '../mocks/banks.json'
import { publishedNews } from '../modules/news'
import { resolveSitePage } from '../modules/site'

async function examples() {
	return { ...home, banks, posts: await publishedNews(10) }
}

// Preserve the original home response for consumers of the section-based CMS.
export default defineEventHandler(
	async (): Promise<Awaited<ReturnType<typeof examples>>> => {
		if (!process.env.DATABASE_URL) return examples()
		const { sections } = await resolveSitePage('/')
		const one = (name: string) =>
			sections.find((s) => s.name === name)?.content ?? {}
		const many = (name: string, key: string) =>
			sections.filter((s) => s.name === name).map((s) => s.content[key])
		const hero = one('Hero')
		const galleries = many('ProjectGallery', 'images')
		const poster = one('ProjectVideo').poster
		if (poster) galleries.push([poster])
		const response: Record<string, unknown> = {
			title: hero.title ?? '',
			slides: hero.slides ?? [],
			tour: (hero.tour as { uid?: string })?.uid ?? '',
			about: one('ProjectOverview').about ?? '',
			stories: many('ProjectIntro', 'story'),
			galleries,
			benefits: many('Benefits', 'group'),
			views: one('BuildingView').views ?? [],
			typical: '',
			typicalImage: '',
			flats: [],
			...one('ApartmentCollections'),
			layouts: one('HomeLayouts').items ?? [],
			layoutsText: one('HomeLayouts').text ?? '',
			finishes: one('Finishes').finishes ?? [],
			tours: many('VirtualTour', 'item'),
			location: {},
			route: [],
			markers: [],
			...one('Location'),
			purchase: {},
			banks: [],
			...one('Purchase'),
			documents: one('Documents').documents ?? [],
			offices: [],
			socials: [],
			officePoints: '',
			...one('Offices'),
			posts: one('NewsPreview').posts ?? [],
			header: one('Header'),
			footer: one('Footer'),
		}
		return response as Awaited<ReturnType<typeof examples>>
	},
)
