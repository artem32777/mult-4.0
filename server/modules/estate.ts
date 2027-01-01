import { and, asc, desc, eq, gte, inArray, lte, isNull, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../database'
import { buildings, flats, complexes, estateSections, floors, completions, unitGroups, unitTypes, unitStatuses, unitFeatures } from '../database/site'

const number = z.coerce.number().finite()
export const filters = z.object({
	type: z.enum(['flat', 'parking', 'commercial', 'storage', 'all']).optional(),
	floor: number.int().optional(), buildingId: number.int().optional(),
	minPrice: number.optional(), maxPrice: number.optional(), minArea: number.optional(), maxArea: number.optional(),
	rooms: z.string().regex(/^\d+(,\d+)*$/).transform(v => v.split(',').map(Number)).optional(),
	features: z.string().max(1000).transform(v => v.split(',')).optional(),
	ids: z.string().max(5000).transform(v => v.split(',')).optional(),
	sort: z.enum(['price', 'expensive', 'area', 'floor']).optional(),
})
export async function offers(q: z.infer<typeof filters> = {}) {
	const visibleFeatures = sql<string[]>`array(select value from unnest(${flats.features}) value where not exists (select 1 from ${unitFeatures} where ${unitFeatures.title}=value and not ${unitFeatures.active}))`
	const rows = await db.select({ id: flats.id, type: flats.type, number: flats.number, buildingId: flats.buildingId, building: buildings.title, complex: buildings.complex,
		section: flats.section, floor: flats.floor, rooms: flats.rooms, price: flats.price, area: flats.area, features: visibleFeatures,
		livingArea: flats.livingArea, kitchenArea: flats.kitchenArea, planoplan: flats.planoplan, compassAngle: flats.compassAngle,
		completion: completions.title,
		image: flats.image, title: flats.title }).from(flats).innerJoin(buildings, eq(flats.buildingId, buildings.id))
		.leftJoin(completions, and(eq(completions.id, buildings.completionId), eq(completions.active, true)))
		.leftJoin(unitTypes, eq(unitTypes.id, flats.unitTypeId))
		.leftJoin(unitGroups, eq(unitGroups.id, unitTypes.typeGroupId))
		.leftJoin(unitStatuses, eq(unitStatuses.id, flats.unitStatusId))
		.leftJoin(complexes, eq(complexes.title, buildings.complex))
		.leftJoin(estateSections, and(eq(estateSections.buildingId, flats.buildingId), eq(estateSections.title, flats.section)))
		.leftJoin(floors, and(eq(floors.buildingId, flats.buildingId), eq(floors.number, flats.floor)))
		.where(and(
			or(isNull(unitTypes.id), eq(unitTypes.active, true)),
			or(isNull(unitGroups.id), eq(unitGroups.active, true)),
			or(isNull(unitStatuses.id), and(eq(unitStatuses.active, true), eq(unitStatuses.hidePrice, false))),
			or(isNull(complexes.id), eq(complexes.active, true)),
			or(isNull(estateSections.id), eq(estateSections.active, true)),
			or(isNull(floors.id), eq(floors.active, true)),
			eq(flats.status, 'available'), eq(buildings.active, true),
			q.type === 'all' ? undefined : eq(flats.type, q.type ?? 'flat'),
			q.floor !== undefined ? eq(flats.floor, q.floor) : undefined, q.buildingId !== undefined ? eq(flats.buildingId, q.buildingId) : undefined,
			q.minPrice !== undefined ? gte(flats.price, q.minPrice) : undefined, q.maxPrice !== undefined ? lte(flats.price, q.maxPrice) : undefined,
			q.minArea !== undefined ? gte(flats.area, q.minArea) : undefined, q.maxArea !== undefined ? lte(flats.area, q.maxArea) : undefined,
			q.rooms ? inArray(flats.rooms, q.rooms) : undefined, q.ids ? inArray(flats.id, q.ids) : undefined,
			q.features ? sql`${visibleFeatures} @> array[${sql.join(q.features.map(v => sql`${v}`), sql`, `)}]::text[]` : undefined))
		.orderBy(q.sort === 'price' ? asc(flats.price) : q.sort === 'expensive' ? desc(flats.price) : q.sort === 'floor' ? asc(flats.floor) : q.sort === 'area' ? asc(flats.area) : asc(flats.buildingId), asc(flats.id))
	return rows
}
