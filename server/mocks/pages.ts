import type { Tour } from '~/modules/tour/types'
import type { PageResponse, PageSection } from '~~/types/Page/PageResponse.ts'
import home from './home.json'
import banks from './banks.json'
import footer from './footer.json'

const header = {
	logoSrc: '/images/home/2050.svg',
	phone: '+7 (812) 335-98-84',
	menuItems: [
		{ href: '/#about-us', label: 'О проекте' },
		{ href: '/search', label: 'Выбор квартиры' },
		{ href: '/news', label: 'Новости и акции' },
		{ href: '/progress', label: 'Ход строительства' },
		{ href: '/#how-buy', label: 'Как купить' },
		{ href: '/#contact', label: 'Контакты' },
	],
}

function page(head: Omit<PageResponse['head'], 'lang'>, sections: PageSection[] = []): PageResponse {
	return { head: { lang: 'ru', ...head }, sections }
}

function sitePage(head: Omit<PageResponse['head'], 'lang'>, sections: PageSection[] = []) {
	return page(head, [
		{ id: 'header', name: 'Header', settings: {}, content: header },
		...sections,
		{ id: 'footer', name: 'Footer', settings: {}, content: footer },
	])
}

function policy(title: string, text: string) {
	return page({ title, robots: 'noindex, nofollow' }, [
		{ id: 'policy-text', name: 'TextSection', settings: {}, content: { title, text } },
	])
}

const tour: Tour = { uid: home.tour, title: home.title }
const homeSections: PageSection[] = [
	{ id: 'gallery', name: 'Hero', settings: {}, content: { title: home.title, slides: home.slides, tour } },
	{ id: 'poisk', name: 'ApartmentSearch', settings: {}, content: {} },
	{ id: 'about-us', name: 'ProjectOverview', settings: {}, content: { about: home.about } },
	...home.stories.map((story, i) => ({
		id: i ? 'about' + (i + 1) : 'about',
		name: 'ProjectIntro',
		settings: { reverse: !i },
		content: { story },
	})),
	{ id: 'gallery2', name: 'ProjectGallery', settings: {}, content: { images: home.galleries[0] ?? [] } },
	{ id: 'project-video', name: 'ProjectVideo', settings: {}, content: { poster: home.galleries[1]?.[0] } },
	...home.benefits.map((group, i) => ({
		id: i ? 'blago' + (i + 1) : 'blago',
		name: 'Benefits',
		settings: { pair: i === 2 },
		content: { group },
	})),
	{ id: 'visual', name: 'BuildingView', settings: {}, content: { views: home.views } },
	{
		id: 'kvartira', name: 'ApartmentCollections', settings: {},
		content: { flats: home.flats, typicalImage: home.typicalImage, typical: home.typical },
	},
	{ id: 'otdelka', name: 'Finishes', settings: {}, content: { finishes: home.finishes } },
	{ id: 'construction', name: 'Construction', settings: {}, content: {} },
	...home.tours.map((item, i) => ({
		id: i ? 'virtualnaia-progulka' : '3d',
		name: 'VirtualTour',
		settings: { small: !!i },
		content: { item, tour },
	})),
	...['Новости и Акции', 'Акции и новости'].map((title, i) => ({
		id: i ? 'novosti2' : 'novosti',
		name: 'NewsPreview',
		settings: { blue: !!i },
		content: { title, posts: home.posts },
	})),
	{ id: 'location', name: 'Location', settings: {}, content: { location: home.location, route: home.route, markers: home.markers } },
	{ id: 'how-buy', name: 'Purchase', settings: {}, content: { purchase: home.purchase, banks } },
	{ id: 'documents', name: 'Documents', settings: {}, content: { documents: home.documents } },
	{ id: 'contact', name: 'Offices', settings: {}, content: { offices: home.offices, socials: home.socials, officePoints: home.officePoints } },
	{ id: 'layouts', name: 'HomeLayouts', settings: {}, content: { text: home.layoutsText, items: home.layouts } },
]

export const pageMocks: Record<string, PageResponse> = {
	'/': sitePage({
		title: 'Жилой комплекс «Берёзка»',
		description: 'Квартиры в ЖК «Берёзка» в районе Тёплый Стан. Планировки, цены и ход строительства.',
		image: home.slides[0]?.src,
	}, homeSections),
	'/search': sitePage({ title: 'Выбор квартиры' }, [
		{ id: 'search', name: 'Catalog', settings: {}, content: { title: 'Выбор квартиры' } },
	]),
	'/favorite': sitePage({ title: 'Избранное' }, [
		{ id: 'favorite', name: 'Catalog', settings: { favorites: true }, content: { title: 'Избранное' } },
	]),
	'/news': sitePage({ title: 'Новости и акции', description: 'Новости и события проекта.' }, [
		{ id: 'news', name: 'News', settings: {}, content: { title: 'Новости и акции' } },
	]),
	'/progress': sitePage({ title: 'Ход строительства', description: 'Новости о ходе строительства.' }, [
		{ id: 'progress', name: 'Progress', settings: {}, content: { title: 'Ход строительства' } },
	]),
	'/about': page({ title: 'О компании', description: 'Информация о компании.' }, [
		{ id: 'company', name: 'TextSection', settings: {}, content: { title: 'О компании', text: 'Контент этой страницы можно будет редактировать в админке.' } },
		{ id: 'project', name: 'TextSection', settings: {}, content: { title: 'О проекте', text: 'Сейчас данные находятся в server/mocks/pages.ts, позднее endpoint можно переключить на отдельный бэкенд.' } },
	]),
	'/policy': policy('Политика конфиденциальности', 'Текст политики конфиденциальности.'),
	'/policy/agreement': policy('Согласие на обработку данных', 'Текст согласия на обработку персональных данных.'),
	'/policy/terms': policy('Пользовательское соглашение', 'Текст пользовательского соглашения.'),
}
