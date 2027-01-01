import type { offers } from './estate'
import type { feedSettings } from '../database/site'
import type { feedFormats } from '../../shared/site'

type Flat = Awaited<ReturnType<typeof offers>>[number]
type Profile = typeof feedSettings.$inferSelect
type Format = keyof typeof feedFormats
const header = '<?xml version="1.0" encoding="UTF-8"?>'
export function escapeXml(value: unknown) {
	return String(value).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
		.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}
function fields(data: Record<string, unknown>) {
	return Object.entries(data).filter(([,v]) => v !== undefined && v !== null && v !== '')
		.map(([key, value]) => '<' + key + '>' + escapeXml(value) + '</' + key + '>').join('')
}
function image(p: Profile, unit: Flat) {
	return unit.image ? new URL(unit.image, p.siteUrl).href : ''
}
function yandex(p: Profile, u: Flat, date: string) {
	const commercial = u.type === 'commercial'
	const size = (name: string, value: number) => value ? '<' + name + '>' + fields({ value, unit: 'кв. м' }) + '</' + name + '>' : ''
	return '<offer internal-id="' + escapeXml(u.id) + '">'
		+ fields({ 'type': 'продажа', ...(commercial
			? { 'category': 'коммерческая', 'commercial-type': 'free purpose', 'commercial-building-type': 'residential building' }
			: { 'property-type': 'жилая', 'category': 'квартира' }),
		'url': new URL('/search?unit=' + encodeURIComponent(u.id) + '&type=' + u.type, p.siteUrl).href, 'creation-date': date })
	+ '<location>' + fields({ 'country': 'Россия', 'locality-name': p.city, 'address': p.address, 'latitude': p.latitude, 'longitude': p.longitude }) + '</location>'
	+ '<sales-agent>' + fields({ name: p.developer, phone: p.salesPhone, organization: p.developer, url: p.siteUrl, category: 'застройщик' }) + '</sales-agent>'
	+ '<price>' + fields({ value: u.price, currency: 'RUB' }) + '</price>'
	+ size('area', u.area) + size('living-space', u.livingArea) + size('kitchen-space', u.kitchenArea)
	+ fields({ 'floor': u.floor, 'floors-total': p.storeys, 'building-name': u.complex, 'built-year': p.readyYear, 'ready-quarter': p.readyQuarter,
		...(commercial ? {} : { 'new-flat': 'да', ...(u.rooms ? { rooms: u.rooms } : { studio: 'да' }) }),
		'image': image(p, u), 'yandex-building-id': p.yandexProject, 'yandex-house-id': p.yandexHouse })
	+ '</offer>'
}
function cian(p: Profile, u: Flat) {
	const apartment = u.type === 'flat'
	const category = apartment ? 'newBuildingFlatSale' : u.type === 'parking' ? 'garageSale' : 'freeAppointmentObjectSale'
	return '<object>' + fields({ Category: category, ExternalId: u.id, Address: p.address })
		+ '<Coordinates>' + fields({ Lat: p.latitude, Lng: p.longitude }) + '</Coordinates>'
		+ '<Phones><PhoneSchema>' + fields({ CountryCode: '+7', Number: p.salesPhone.slice(2) }) + '</PhoneSchema></Phones>'
		+ fields({ TotalArea: u.area, FloorNumber: u.floor, ...(apartment ? { FlatRoomsCount: u.rooms || 9, LivingArea: u.livingArea || undefined, KitchenArea: u.kitchenArea || undefined } : {}) })
		+ '<JKSchema>' + fields({ Id: p.cianProject, Name: u.complex }) + '<House>' + fields({ Id: p.cianHouse, Name: u.building })
		+ (apartment ? '<Flat>' + fields({ FlatNumber: u.number, SectionNumber: u.section }) + '</Flat>' : '')
		+ '</House><Developer>' + fields({ Id: p.cianDeveloper, Name: p.developer }) + '</Developer></JKSchema>'
		+ (u.image ? '<LayoutPhoto>' + fields({ FullUrl: image(p, u) }) + '</LayoutPhoto>' : '')
		+ '<Building>' + fields({ FloorsCount: p.storeys }) + '<Deadline>' + fields({ Quarter: p.readyQuarter, Year: p.readyYear, IsComplete: p.complete }) + '</Deadline></Building>'
		+ '<BargainTerms>' + fields({ Price: u.price, Currency: 'rur', MortgageAllowed: apartment, SaleType: 'fz214' }) + '</BargainTerms></object>'
}
function domclick(p: Profile, units: Flat[]) {
	return '<building>' + fields({ id: p.domclickHouse, name: units[0]!.building, floors: p.storeys }) + '<flats>'
		+ units.map(u => '<flat>' + fields({ flat_id: u.id, apartment: u.number, floor: u.floor, room: u.rooms, price: u.price, area: u.area, plan: image(p, u) }) + '</flat>').join('')
		+ '</flats></building>'
}
export function generateFeed(format: Format, profiles: Profile[], rows: Flat[]) {
	const date = new Date().toISOString()
	const type = format.endsWith('commercial') ? 'commercial' : format === 'cian-parking' ? 'parking' : 'flat'
	const projects = new Map<string, { profile: Profile, name: string, houses: string[] }>()
	const parts: string[] = []
	for (const p of profiles) {
		if (!p.active) continue
		const units = rows.filter(u => u.buildingId === p.buildingId && u.type === type)
		if (!units.length) continue
		if (format === 'domclick' && p.domclickProject && p.domclickHouse && p.domclickDeveloper) {
			const project = projects.get(p.domclickProject) ?? { profile: p, name: units[0]!.complex, houses: [] as string[] }
			project.houses.push(domclick(p, units))
			projects.set(p.domclickProject, project)
		}
		if (format.startsWith('cian') && p.cianProject && p.cianHouse && p.cianDeveloper)
			for (const unit of units) parts.push(cian(p, unit))
		if (format.startsWith('yandex') && p.yandexProject && p.yandexHouse)
			for (const unit of units) parts.push(yandex(p, unit, date))
	}
	if (format === 'domclick') return header + '<complexes>' + [...projects.values()].map(({ profile: p, name, houses }) =>
		'<complex>' + fields({ id: p.domclickProject, name, latitude: p.latitude, longitude: p.longitude, address: p.address })
		+ '<developer>' + fields({ id: p.domclickDeveloper, name: p.developer, phone: p.salesPhone, site: p.siteUrl }) + '</developer>'
		+ '<buildings>' + houses.join('') + '</buildings></complex>').join('') + '</complexes>'
	if (format.startsWith('cian')) return header + '<feed><feed_version>2</feed_version>' + parts.join('') + '</feed>'
	return header + '<realty-feed xmlns="http://webmaster.yandex.ru/schemas/feed/realty/2010-06">' + fields({ 'generation-date': date }) + parts.join('') + '</realty-feed>'
}
