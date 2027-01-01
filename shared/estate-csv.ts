import { parse } from 'csv-parse/browser/esm/sync'
import { flatSchema, directorySchemas } from './site'

export type Estate = {
	buildings: { id: number, complex: string, title: string, active?: boolean, version?: number, completionId?: number | null }[]
	completions?: { id: number, eventDate: string }[]
	floors?: { id: number, buildingId: number, number: number }[]
	estateSections?: { id: number, buildingId: number, title: string }[]
	unitStatuses?: { id: number, title: string, status: string }[]
	unitGroups?: { id: number, type: string, title: string }[]
	unitTypes?: { id: number, typeGroupId: number, title: string }[]
	flats: {
		id: string
		externalId?: string | null
		version: number
		image: string
		unitStatusId?: number | null
		unitTypeId?: number | null
		status?: string
		type?: string
		title?: string
	}[]
}

const types = new Map([
	['квартиры', 'flat'],
	['коммерция', 'commercial'],
	['паркинги', 'parking'],
	['кладовки', 'storage'],
])
const statuses = new Map([
	['свободно', 'available'],
	['продано', 'sold'],
	['забронировано', 'reserved'],
	['скрыто', 'hidden'],
])
const normalize = (s: string) => s.trim().toLowerCase()
const numeric = (s: string) =>
	s.trim() ? Number(s.replace(/\s/g, '').replace(',', '.')) : NaN

// Columns follow Kelnik EstateImport Sources/Csv/Mapper. Foreign URLs are never fetched.
export function legacyCsv(text: string, estate: Estate) {
	const rows: string[][] = parse(text, {
		delimiter: ';',
		bom: true,
		skip_empty_lines: true,
		trim: true,
		max_record_size: 100000,
	})
	if (
		/^(?:external[ _-]?id|внешний (?:id|идентификатор))$/i.test(
			rows[0]?.[0] ?? '',
		)
	)
		rows.shift()
	return importRows(rows, estate)
}

export function importRows(rows: string[][], estate: Estate) {
	if (!rows.length || rows.length > 10000)
		throw new Error('В файле должно быть от 1 до 10 000 помещений')
	const known = new Map<string, Estate['flats']>()
	for (const flat of estate.flats)
		if (flat.externalId) {
			const list = known.get(flat.externalId) ?? []
			list.push(flat)
			known.set(flat.externalId, list)
		}
	const seen = new Set<string>()
	const next = (items?: { id: number }[]) => (items ?? []).reduce((n, r) => Math.max(n, r.id), 0) + 1
	let dateId = next(estate.completions)
	let sectionId = next(estate.estateSections)
	let floorId = next(estate.floors)
	const dates = new Map(estate.completions?.map(c => [c.eventDate, c.id]))
	const completions: ReturnType<typeof directorySchemas.completions.parse>[] = []
	const buildings = new Map<number, Estate['buildings'][number]>()
	const estateSections: ReturnType<typeof directorySchemas.estateSections.parse>[] = []
	const floors: ReturnType<typeof directorySchemas.floors.parse>[] = []
	const knownSections = new Set(estate.estateSections?.map(s => s.buildingId + ':' + s.title))
	const knownFloors = new Set(estate.floors?.map(f => f.buildingId + ':' + f.number))
	const flats = rows.map((row, index) => {
		const error = (message: string) =>
			new Error('Запись ' + (index + 1) + ' — ' + message)
		const externalId = row[0]
		if (row.length < 17 || row.length > 19 || !externalId)
			throw error('нужны 17–19 столбцов и внешний ID')
		if (seen.has(externalId)) throw error('повтор внешнего ID')
		seen.add(externalId)
		const matches = known.get(externalId) ?? []
		if (matches.length > 1)
			throw error('несколько помещений с таким внешним ID')
		const existing = matches[0]
		const houses = estate.buildings.filter(
			(b) =>
				normalize(b.complex) === normalize(row[8]!)
				&& normalize(b.title).replace(/^корпус\s+/, '')
				=== normalize(row[9]!).replace(/^корпус\s+/, ''),
		)
		if (houses.length !== 1) throw error('проверьте название ЖК и корпус')
		const house = houses[0]!
		const date = row[14]?.replace(/^(\d{2})\.(\d{2})\.(\d{4})$/, '$3-$2-$1')
		if (date) {
			let completionId = dates.get(date)
			if (!completionId) {
				const result = directorySchemas.completions.safeParse({ id: dateId, active: true, eventDate: date,
					title: Math.ceil(Number(date.slice(5, 7)) / 3) + ' кв. ' + date.slice(0, 4) })
				if (!result.success) throw error('дата сдачи должна быть в формате ГГГГ-ММ-ДД или ДД.ММ.ГГГГ')
				completionId = dateId++
				dates.set(date, completionId)
				completions.push(result.data)
			}
			const prior = buildings.get(house.id)
			if (prior && prior.completionId !== completionId) throw error('разные сроки сдачи одного корпуса')
			buildings.set(house.id, { ...house, completionId })
		}
		const group = estate.unitGroups?.find(g => normalize(g.title) === normalize(row[12]!))
		const type = group?.type ?? types.get(normalize(row[12]!))
		if (!type) throw error('неизвестная группа помещений')
		const state = estate.unitStatuses?.find(s => normalize(s.title) === normalize(row[6]!))
		const status = state?.status ?? statuses.get(normalize(row[6]!))
		const matchingType = estate.unitTypes?.find(t => normalize(t.title) === normalize(row[13]!)
			&& estate.unitGroups?.some(g => g.id === t.typeGroupId && g.type === type))
		const local = row[15]?.startsWith('/') ? row[15] : undefined
		const result = flatSchema.safeParse({
			id: existing?.id ?? crypto.randomUUID(),
			externalId,
			number: row[1],
			area: numeric(row[2]!),
			rooms: row[5] || type === 'flat' ? numeric(row[5]!) : 0,
			status,
			unitStatusId: state?.id ?? (existing?.status === status ? existing?.unitStatusId : null),
			unitTypeId: matchingType?.id ?? (existing?.type === type && existing?.title === row[13] ? existing.unitTypeId : null),
			livingArea: row[3] ? numeric(row[3]) : undefined,
			kitchenArea: row[4] ? numeric(row[4]) : undefined,
			planoplan: row[17] || undefined,
			compassAngle: row[18] ? numeric(row[18]) : undefined,
			price: numeric(row[7]!),
			buildingId: houses[0]!.id,
			section: row[10],
			floor: numeric(row[11]!),
			type,
			title: row[13],
			image: local || existing?.image || '',
			features: row[16]!
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean),
		})
		if (!result.success)
			throw error(
				'проверьте поля '
				+ result.error.issues.map((i) => i.path.join('.')).join(', '),
			)
		const { buildingId, section, floor } = result.data
		if (section && !knownSections.has(buildingId + ':' + section)) {
			estateSections.push(directorySchemas.estateSections.parse({ id: sectionId++, buildingId, title: section, active: true }))
			knownSections.add(buildingId + ':' + section)
		}
		if (!knownFloors.has(buildingId + ':' + floor)) {
			floors.push(directorySchemas.floors.parse({ id: floorId++, buildingId, title: String(floor), number: floor, active: true }))
			knownFloors.add(buildingId + ':' + floor)
		}
		return { ...result.data, version: existing?.version ?? 0 }
	})
	return { buildings: [...buildings.values()].filter(b => estate.buildings.find(o => o.id === b.id)?.completionId !== b.completionId),
		completions, estateSections, floors, flats }
}
