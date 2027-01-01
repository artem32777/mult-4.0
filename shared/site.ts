import { z } from 'zod'

export const label = z.string().trim().min(1).max(300)
const short = z.string().trim().max(500)
export const link = z
	.string()
	.max(2048)
	.regex(/^(?:\/(?![/\\])|#|https?:\/\/)[^\s\\]*$/i)
export const imagePath = z
	.string()
	.regex(/^\/(?:images\/[\w./-]+|api\/media\/[\da-f-]{36}|logo\.svg)$/i)
	.refine((v) => !v.includes('..'))
const percent = z.number().min(0).max(100)
const term = z.number().int().min(1).max(100)
const coords = z.string().regex(/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/)
const path = z
	.string()
	.max(300)
	.regex(/^\/(?:[a-z0-9_-]+(?:\/[a-z0-9_-]+)*)?$/)
	.refine((v) => !/^\/(?:api|admin|auth|_nuxt)(?:\/|$)/.test(v))
export const sections = [
	'Header',
	'Footer',
	'Hero',
	'ApartmentSearch',
	'ProjectOverview',
	'ProjectIntro',
	'ProjectGallery',
	'ProjectVideo',
	'Benefits',
	'BuildingView',
	'ApartmentCollections',
	'Finishes',
	'Construction',
	'VirtualTour',
	'NewsPreview',
	'Location',
	'Purchase',
	'Documents',
	'Offices',
	'HomeLayouts',
	'Catalog',
	'News',
	'Progress',
	'TextSection',
] as const
const section = z.object({
	id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
	name: z.enum(sections),
	settings: z.record(z.unknown()),
	content: z.record(z.unknown()),
})
const menuLink = z.object({
	label, href: link,
	device: z.enum(['all', 'desktop', 'mobile']).default('all'),
	marked: z.boolean().default(false),
	newTab: z.boolean().default(false),
})
const submenu = menuLink.extend({ children: z.array(menuLink).max(100).default([]) })
const reference = z.number().int().positive().nullable().default(null)
export const entrySchemas = {
	flatBlocks: z.object({
		title: label, area: label, floor: label, price: label, typical: z.boolean(),
		images: z.array(imagePath).max(20), features: z.array(label).max(100),
		planoplan: z.string().regex(/^[a-zA-Z0-9_-]{0,100}$/),
	}),
	forms: z.object({
		title: label,
		slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
		fields: z
			.array(
				z.object({
					key: z
						.string()
						.regex(/^[a-z][a-z0-9_]{0,40}$/)
						.refine((k) => !(k in Object.prototype)),
					title: label,
					type: z.enum(['text', 'phone', 'email', 'textarea']),
					required: z.boolean(),
				}),
			)
			.min(1)
			.max(25)
			.refine((items) => new Set(items.map((i) => i.key)).size === items.length),
	}),
	translations: z.object({
		name: label,
		locale: z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/),
		value: z.string().max(8000),
	}),
	visual: z.object({
		title: label,
		selector: label,
		node: label,
		parent: short,
		image: imagePath,
		width: z.number().positive(),
		height: z.number().positive(),
		pointers: z.array(z.object({
			x: z.number().min(0).max(100000),
			y: z.number().min(0).max(100000),
			size: z.number().int().min(10).max(300),
			title: label,
			planoplan: z.string().regex(/^[a-zA-Z0-9_-]{0,100}$/),
		})).max(150).default([]),
		masks: z
			.array(
				z.object({
					path: z
						.string()
						.regex(/^[Mm][MmZzLlHhVvCcSsQqTtAa0-9., +\-\sEe]+$/)
						.max(100000),
					target: label,
					unit: z.boolean(),
					title: label,
				}),
			)
			.max(500),
	}),
	documentGroups: z.object({ title: label }),
	documentCategories: z.object({ title: label, groupId: reference, alias: short.default('') }),
	documents: z.object({
		categoryId: reference,
		author: short.default(''),
		title: label,
		group: label,
		date: z.string().date(),
		href: z
			.string()
			.regex(/^\/(?:images\/[\w./-]+|api\/documents\?id=[a-f0-9-]{36})$/)
			.refine((v) => !v.includes('..')),
	}),
	progressGroups: z.object({ title: label }),
	finishGroups: z.object({ title: label, planoplan: z.string().regex(/^[a-zA-Z0-9_-]{0,100}$/).default('') }),
	lenders: z.object({ title: label, logo: imagePath.or(z.literal('')), url: link.or(z.literal('')), description: z.string().max(8000) }),
	albums: z.object({
		progressGroupId: reference,
		comment: short.default(''),
		description: z.string().max(8000).default(''),
		publishDate: z.string().date().or(z.literal('')).default(''),
		videos: z.array(link).max(20).default([]),
		title: label,
		year: z.string().regex(/^\d{4}$/),
		building: label,
		photos: z.array(imagePath).min(1).max(100),
	}),
	cameras: z.object({ progressGroupId: reference, description: z.string().max(8000).default(''), title: label, image: imagePath, url: link.or(z.literal('')).default('') }),
	banks: z
		.object({
			lenderId: reference,
			comment: short.default(''),
			description: z.string().max(8000).default(''),
			name: label,
			logo: imagePath,
			minTerm: term,
			maxTerm: term,
			minDeposit: percent,
			maxDeposit: percent,
			rate: percent.positive(),
			program: short,
		})
		.refine((v) => v.minTerm <= v.maxTerm && v.minDeposit <= v.maxDeposit),
	offices: z.object({
		title: label,
		address: short,
		phone: short,
		email: z.string().email().or(z.literal('')),
		route: link.or(z.literal('')),
		coords: coords.or(z.literal('')),
		schedule: z.array(z.object({ day: label, time: label })),
	}),
	socials: z.object({ name: label, href: link, image: imagePath }),
	finishes: z.object({
		finishGroupId: reference,
		name: label,
		image: imagePath,
		points: z.array(z.object({ x: percent, y: percent, title: label })),
	}),
	menu: menuLink.extend({ children: z.array(submenu).max(100).default([]) }),
	settings: z.object({
		phone: label,
		logoSrc: imagePath,
		logo: imagePath,
		copyright: label,
		disclaimer: z.string().max(10000),
	}),
	pages: z.object({
		path,
		head: z.object({
			title: label,
			lang: label,
			description: short.optional(),
			image: imagePath.optional(),
			canonical: link.optional(),
			robots: short.optional(),
		}),
		sections: z
			.array(section)
			.max(150)
			.refine((items) => new Set(items.map((v) => v.id)).size === items.length),
	}),
}
export type Kind = keyof typeof entrySchemas
export type Data<K extends Kind> = z.infer<(typeof entrySchemas)[K]>
export const kinds = Object.keys(entrySchemas) as [Kind, ...Kind[]]
export const titles: Record<Kind, string> = {
	flatBlocks: 'Типовые планировки',
	forms: 'Формы',
	translations: 'Переводы',
	visual: 'Визуальный выбор',
	pages: 'Страницы',
	menu: 'Меню',
	settings: 'Шапка и подвал',
	documentGroups: 'Группы документов',
	documentCategories: 'Категории документов',
	documents: 'Документы',
	albums: 'Фотоотчёты',
	cameras: 'Камеры',
	lenders: 'Банки',
	banks: 'Ипотечные программы',
	progressGroups: 'Группы строительства',
	finishGroups: 'Варианты отделки',
	offices: 'Офисы',
	socials: 'Социальные сети',
	finishes: 'Фотографии отделки',
}
export const relations: Partial<Record<Kind, { parent: Kind, field: string, titleField?: string }>> = {
	documentCategories: { parent: 'documentGroups', field: 'groupId' },
	documents: { parent: 'documentCategories', field: 'categoryId', titleField: 'group' },
	albums: { parent: 'progressGroups', field: 'progressGroupId', titleField: 'building' },
	cameras: { parent: 'progressGroups', field: 'progressGroupId' },
	finishes: { parent: 'finishGroups', field: 'finishGroupId', titleField: 'name' },
	banks: { parent: 'lenders', field: 'lenderId', titleField: 'name' },
}
export function parentFields(kind: Kind, parent: Record<string, unknown>) {
	const title = relations[kind]?.titleField
	return { ...(title ? { [title]: parent.title } : {}), ...(kind === 'banks' ? { logo: parent.logo } : {}) }
}
const directory = z.object({
	id: z.number().int().positive().max(2147483647),
	title: label,
	active: z.boolean(),
	externalId: short.default(''),
})
const level = z.number().int().min(-20).max(500)
const range = directory.extend({ slug: short.default(''), floorMin: level.default(0), floorMax: level.default(0) })
const validRange = (v: { floorMin: number, floorMax: number }) => v.floorMin <= v.floorMax
const unitType = z.enum(['flat', 'parking', 'commercial', 'storage'])
const unitStatus = z.enum(['available', 'reserved', 'sold', 'hidden'])
export const feedFormats = {
	'yandex': 'Яндекс · квартиры',
	'yandex-commercial': 'Яндекс · коммерция',
	'cian': 'ЦИАН · квартиры',
	'cian-commercial': 'ЦИАН · коммерция',
	'cian-parking': 'ЦИАН · паркинги',
	'domclick': 'Домклик · квартиры',
}
export const directorySchemas = {
	feedSettings: directory.extend({
		buildingId: directory.shape.id, city: label, address: label,
		latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
		developer: label, salesPhone: z.string().regex(/^\+7\d{10}$/),
		siteUrl: z.string().url().refine(value => {
			if (!URL.canParse(value)) return false
			const u = new URL(value)
			return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password && u.origin === value.replace(/\/$/, '')
		}),
		storeys: z.number().int().min(1).max(500), readyQuarter: z.number().int().min(1).max(4),
		readyYear: z.number().int().min(1900).max(2200), complete: z.boolean(),
		cianProject: short, cianHouse: short, cianDeveloper: short, yandexProject: short, yandexHouse: short,
		domclickProject: short, domclickHouse: short, domclickDeveloper: short,
	}).refine(v => !v.active || !!((v.cianProject && v.cianHouse && v.cianDeveloper) || (v.yandexProject && v.yandexHouse) || (v.domclickProject && v.domclickHouse && v.domclickDeveloper))),
	unitGroups: directory.extend({ type: unitType, slug: short, living: z.boolean() }),
	unitTypes: directory.extend({ typeGroupId: directory.shape.id, slug: short, shortTitle: short, rooms: z.number().int().min(0).max(100) }),
	unitStatuses: directory.extend({ status: unitStatus, hidePrice: z.boolean(), additionalText: short, color: z.string().regex(/^#[0-9a-f]{6}$/i) }),
	unitFeatures: directory,
	complexes: range.extend({ address: short.default('') }).refine(validRange, { path: ['floorMax'] }),
	completions: directory.extend({ eventDate: z.string().date() }),
	estateSections: range.extend({ buildingId: directory.shape.id }).refine(validRange, { path: ['floorMax'] }),
	floors: directory.extend({ buildingId: directory.shape.id, number: level }),
}
export const buildingSchema = z.object({
	id: z.number().int().positive(),
	title: label,
	complex: label,
	completionId: directory.shape.id.nullable().optional(),
	active: z.boolean(),
})
export const flatSchema = z.object({
	type: unitType.default('flat'),
	unitTypeId: directory.shape.id.nullable().optional(),
	unitStatusId: directory.shape.id.nullable().optional(),
	number: short.default(''),
	externalId: short.nullable().optional(),
	id: z.string().regex(/^[a-zA-Z0-9_-]{1,90}$/),
	buildingId: z.number().int().positive(),
	section: short,
	floor: z.number().int().min(-20).max(500),
	rooms: z.number().int().min(0).max(100),
	area: z.number().positive().max(1e6),
	livingArea: z.number().min(0).max(1e6).optional(),
	kitchenArea: z.number().min(0).max(1e6).optional(),
	planoplan: z.string().regex(/^[a-zA-Z0-9_-]{0,100}$/).optional(),
	compassAngle: z.number().min(0).max(360).optional(),
	price: z.number().nonnegative().max(1e13),
	features: z.array(label).max(100),
	title: label,
	image: imagePath.or(z.literal('')),
	status: unitStatus,
})
export const leadSchema = z
	.object({ name: z.string().trim().min(2).max(150), phone: z.string().regex(/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/), unitId: flatSchema.shape.id.optional() })
	.strict()
