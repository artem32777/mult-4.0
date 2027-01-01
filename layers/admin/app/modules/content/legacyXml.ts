import { importRows, type Estate } from './legacyCsv'

const groupNames = new Map([
	['квартира', 'Квартиры'],
	['коммерческое помещение', 'Коммерция'],
	['машино-место', 'Паркинги'],
	['паркинг', 'Паркинги'],
	['кладовая', 'Кладовки'],
	['кладовка', 'Кладовки'],
])
const building = (s: string) =>
	s
		.toLowerCase()
		.replace(/^корпус\s+/, '')
		.trim()

export function flatRow(
	fields: Map<string, string>,
	estate: Estate,
	index: number,
) {
	const field = (name: string) => fields.get(name) ?? ''
	const houses = estate.buildings.filter(
		(b) => building(b.title) === building(field('Housing')),
	)
	if (houses.length !== 1)
		throw new Error('Запись ' + (index + 1) + ' — проверьте корпус Housing')
	const group
		= groupNames.get(field('FlatType').toLowerCase()) ?? field('FlatType')
	const design = field('Design')
	const rooms = field('RoomsCount')
	const studio = rooms === '1' && design.toLowerCase() === 'студия'
	const title = studio
		? 'Студия'
		: group === 'Квартиры'
			? rooms + '-комнатная квартира'
			: field('FlatType')
	const features = [field('Finishing'), design].filter(Boolean).join(',')
	return [
		field('ID'),
		field('Num'),
		field('SquareTotal'),
		field('SquareLive'),
		field('SquareKitchen'),
		studio ? '0' : rooms,
		field('StateBase'),
		field('PriceTotal'),
		houses[0]!.complex,
		houses[0]!.title,
		field('NumberOfSection'),
		field('Floor'),
		group,
		title,
		field('CompletionDate'),
		'',
		features,
		field('PlanoplanCode'),
		field('CompassAngle'),
	]
}

export function legacyXml(text: string, estate: Estate) {
	if (/<!DOCTYPE|<!ENTITY/i.test(text))
		throw new Error('В файле запрещены DTD и объявления сущностей')
	const doc = new DOMParser().parseFromString(text, 'application/xml')
	if (doc.querySelector('parsererror')) throw new Error('В файле ошибка XML')
	const items = doc.getElementsByTagName('Flat')
	if (!items.length || items.length > 10000)
		throw new Error('В файле должно быть от 1 до 10 000 элементов Flat')
	const rows = Array.from(items, (item, i) => {
		const fields = new Map<string, string>()
		for (const field of Array.from(item.children)) {
			if (field.children.length) continue
			if (fields.has(field.tagName))
				throw new Error(
					'Запись ' + (i + 1) + ' — повтор тега ' + field.tagName,
				)
			fields.set(field.tagName, field.textContent?.trim() ?? '')
		}
		return flatRow(fields, estate, i)
	})
	return importRows(rows, estate)
}
