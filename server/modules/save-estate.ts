import { isDeepStrictEqual } from 'node:util'
import { createError } from 'h3'
import { and, eq, sql, arrayContains, desc } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../database'
import { buildings, flats, estateRuns, changes, complexes, completions, estateSections, floors, unitGroups, unitTypes, unitStatuses, unitFeatures, feedSettings } from '../database/site'
import { buildingSchema, flatSchema, directorySchemas } from '../../shared/site'
import { handleMediaConflict } from './media'

const meta = {
	action: z.enum(['save', 'delete']),
	version: z.number().int().positive().optional(),
}
const directories = { complexes, completions, estateSections, floors, unitGroups, unitTypes, unitStatuses, unitFeatures, feedSettings }
export const estateSchema = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('feedSettings'), ...meta, data: directorySchemas.feedSettings }),
	z.object({ kind: z.literal('unitGroups'), ...meta, data: directorySchemas.unitGroups }),
	z.object({ kind: z.literal('unitTypes'), ...meta, data: directorySchemas.unitTypes }),
	z.object({ kind: z.literal('unitStatuses'), ...meta, data: directorySchemas.unitStatuses }),
	z.object({ kind: z.literal('unitFeatures'), ...meta, data: directorySchemas.unitFeatures }),
	z.object({ kind: z.literal('complexes'), ...meta, data: directorySchemas.complexes }),
	z.object({ kind: z.literal('completions'), ...meta, data: directorySchemas.completions }),
	z.object({ kind: z.literal('estateSections'), ...meta, data: directorySchemas.estateSections }),
	z.object({ kind: z.literal('floors'), ...meta, data: directorySchemas.floors }),
	z.object({ kind: z.literal('flats'), ...meta, data: flatSchema }),
	z.object({ kind: z.literal('buildings'), ...meta, data: buildingSchema }),
	z.object({
		kind: z.literal('import'),
		source: z.enum(['json', 'csv', 'xml']).default('json'),
		data: z.object({
			feedSettings: z.array(directorySchemas.feedSettings).max(500).optional(),
			unitGroups: z.array(directorySchemas.unitGroups).max(5000).optional(),
			unitTypes: z.array(directorySchemas.unitTypes).max(5000).optional(),
			unitStatuses: z.array(directorySchemas.unitStatuses).max(5000).optional(),
			unitFeatures: z.array(directorySchemas.unitFeatures).max(5000).optional(),
			complexes: z.array(directorySchemas.complexes).max(500).optional(),
			completions: z.array(directorySchemas.completions).max(1000).optional(),
			estateSections: z.array(directorySchemas.estateSections).max(5000).optional(),
			floors: z.array(directorySchemas.floors).max(10000).optional(),
			buildings: z.array(buildingSchema.extend({ version: z.number().int().positive().optional() })).max(500),
			flats: z
				.array(
					flatSchema.extend({
						version: z.number().int().nonnegative().optional(),
					}),
				)
				.max(10000),
		}),
	}),
])
function cover(image: string) {
	return image.startsWith('/api/media/') ? image.slice(11) : null
}
type Staff = { user: { id: string }, canRead: (resource: 'estate' | 'media', action?: string) => Promise<boolean> }

export async function saveEstate(input: z.infer<typeof estateSchema>, staff: Staff, fingerprint?: string) {
	const action = input.kind === 'import' ? 'import' : input.action === 'save' ? 'write' : 'delete'
	const run = input.kind === 'import'
		? {
				actor: staff.user.id, source: input.source, total: input.data.flats.length, fingerprint,
			}
		: null
	return db
		.transaction(async (tx) => {
			await tx.execute(sql`select pg_advisory_xact_lock(445411)`)
			if (fingerprint) {
				const [last] = await tx.select().from(estateRuns).where(eq(estateRuns.actor, 'scheduler')).orderBy(desc(estateRuns.id)).limit(1)
				if (last?.fingerprint === fingerprint && !last.error) return { ok: true, skipped: true }
			}
			const validateUnits = async (rows: z.infer<typeof flatSchema>[]) => {
				const types = await tx.select({ id: unitTypes.id, type: unitGroups.type }).from(unitTypes)
					.innerJoin(unitGroups, eq(unitTypes.typeGroupId, unitGroups.id))
				const states = await tx.select().from(unitStatuses)
				for (const row of rows) {
					if (row.unitTypeId && !types.some(t => t.id === row.unitTypeId && t.type === row.type)) throw createError({ statusCode: 409 })
					if (row.unitStatusId && !states.some(s => s.id === row.unitStatusId && s.status === row.status)) throw createError({ statusCode: 409 })
				}
			}
			const log = async (record: string) =>
				tx
					.insert(changes)
					.values({
						actor: staff.user.id,
						resource: input.kind,
						record,
						action,
					})
			if (input.kind === 'import') {
				if (!(await staff.canRead('estate', 'write')))
					throw createError({ statusCode: 403 })
				if (
					input.data.flats.some((f) => cover(f.image))
					&& !(await staff.canRead('media'))
				)
					throw createError({ statusCode: 403 })
				const ids = input.data.flats.map((row) => row.id)
				const external = input.data.flats
					.map((row) => row.externalId)
					.filter(Boolean)
				if (
					new Set(ids).size !== ids.length
						|| new Set(external).size !== external.length
				)
					throw createError({ statusCode: 409 })
				const existing = await tx
					.select({ id: flats.id, externalId: flats.externalId })
					.from(flats)
				const byExternal = new Map(
					existing.filter((v) => v.externalId).map((v) => [v.externalId, v.id]),
				)
				// A snapshot can fill empty directories. Renames must use the editor to update related rows.
				const missing = async <T extends { id: number }>(table: typeof directories[keyof typeof directories], rows?: T[]) => {
					if (!rows?.length) return []
					const current = new Map((await tx.select().from(table)).map(({ version: _, ...row }) => [row.id, row]))
					return rows.filter(row => {
						const prior = current.get(row.id)
						if (prior && !isDeepStrictEqual(row, prior)) throw createError({ statusCode: 409 })
						return !prior
					})
				}
				const newUnitGroups = await missing(unitGroups, input.data.unitGroups)
				if (newUnitGroups.length) await tx.insert(unitGroups).values(newUnitGroups)
				const newUnitTypes = await missing(unitTypes, input.data.unitTypes)
				if (newUnitTypes.length) await tx.insert(unitTypes).values(newUnitTypes)
				const newUnitStatuses = await missing(unitStatuses, input.data.unitStatuses)
				if (newUnitStatuses.length) await tx.insert(unitStatuses).values(newUnitStatuses)
				const newUnitFeatures = await missing(unitFeatures, input.data.unitFeatures)
				if (newUnitFeatures.length) await tx.insert(unitFeatures).values(newUnitFeatures)
				const projects = await missing(complexes, input.data.complexes)
				const dates = await missing(completions, input.data.completions)
				if (projects.length) await tx.insert(complexes).values(projects)
				if (dates.length) await tx.insert(completions).values(dates)
				for (const { version, ...row } of input.data.buildings) {
					const [prior] = await tx.select({ version: buildings.version }).from(buildings).where(eq(buildings.id, row.id))
					if (prior && version && prior.version !== version) throw createError({ statusCode: 409 })
					await tx
						.insert(buildings)
						.values(row)
						.onConflictDoUpdate({
							target: buildings.id,
							set: { ...row, version: sql`${buildings.version}+1` },
						})
				}
				const feeds = await missing(feedSettings, input.data.feedSettings)
				if (feeds.length) await tx.insert(feedSettings).values(feeds)
				const sections = await missing(estateSections, input.data.estateSections)
				const levels = await missing(floors, input.data.floors)
				if (sections.length) await tx.insert(estateSections).values(sections)
				if (levels.length) await tx.insert(floors).values(levels)
				await validateUnits(input.data.flats)
				const snapshot = input.data.floors && input.data.estateSections && input.data.complexes && input.data.completions
				const knownIds = new Set(existing.map(row => row.id))
				for (const { version, ...row } of input.data.flats) {
					const other = row.externalId && byExternal.get(row.externalId)
					if (other && other !== row.id) throw createError({ statusCode: 409 })
					const values = { ...row, unitTypeId: row.unitTypeId ?? null, unitStatusId: row.unitStatusId ?? null, cover: cover(row.image) }
					if (version !== undefined) {
						if (!version || (snapshot && !knownIds.has(row.id))) await tx.insert(flats).values(values)
						else {
							const saved = await tx
								.update(flats)
								.set({ ...values, version: version + 1 })
								.where(and(eq(flats.id, row.id), eq(flats.version, version)))
								.returning({ id: flats.id })
							if (!saved.length) throw createError({ statusCode: 409 })
						}
						continue
					}
					await tx
						.insert(flats)
						.values(values)
						.onConflictDoUpdate({
							target: flats.id,
							set: { ...values, version: sql`${flats.version}+1` },
						})
				}
				const created = ids.filter(id => !knownIds.has(id)).length
				await tx.insert(estateRuns).values({ ...run!, created, updated: ids.length - created })
				await log(String(input.data.flats.length))
				return { ok: true }
			}
			const { version } = input
			if (input.action === 'delete' && !version)
				throw createError({ statusCode: 400 })
			if (input.kind !== 'buildings' && input.kind !== 'flats') {
				const table = directories[input.kind]
				const where = and(eq(table.id, input.data.id), eq(table.version, version ?? 0))
				const remove = input.action === 'delete'
				const conflict = () => createError({ statusCode: 409 })
				if (version) {
					const [prior] = await tx.select().from(table).where(where).for('update')
					if (!prior) throw conflict()
					if (input.kind === 'unitFeatures' && (remove || prior.title !== input.data.title)) {
						const linked = arrayContains(flats.features, [prior.title])
						if (remove) {
							if ((await tx.select().from(flats).where(linked).limit(1)).length) throw conflict()
						} else {
							await tx.update(flats).set({ features: sql`array_replace(${flats.features}, ${prior.title}, ${input.data.title})`, version: sql`${flats.version}+1` }).where(linked)
						}
					}
					if (input.kind === 'unitStatuses' && 'status' in prior && !remove && prior.status !== input.data.status) {
						await tx.update(flats).set({ status: input.data.status, version: sql`${flats.version}+1` }).where(eq(flats.unitStatusId, prior.id))
					}
					if (input.kind === 'unitGroups' && 'type' in prior && prior.type !== input.data.type
						&& (await tx.select().from(unitTypes).where(eq(unitTypes.typeGroupId, prior.id)).limit(1)).length) throw conflict()
					if (input.kind === 'unitTypes' && 'typeGroupId' in prior && prior.typeGroupId !== input.data.typeGroupId
						&& (await tx.select().from(flats).where(eq(flats.unitTypeId, prior.id)).limit(1)).length) throw conflict()
					if (input.kind === 'complexes' && (remove || prior.title !== input.data.title)) {
						const linked = eq(buildings.complex, prior.title)
						if (remove) {
							if ((await tx.select().from(buildings).where(linked).limit(1)).length) throw conflict()
						} else {
							await tx.update(buildings).set({ complex: input.data.title, version: sql`${buildings.version}+1` }).where(linked)
						}
					}
					if (input.kind !== 'feedSettings' && 'buildingId' in prior && !('city' in prior) && 'buildingId' in input.data) {
						const linked = and(eq(flats.buildingId, prior.buildingId),
							'number' in prior ? eq(flats.floor, prior.number) : eq(flats.section, prior.title))
						if (remove || prior.buildingId !== input.data.buildingId) {
							if ((await tx.select().from(flats).where(linked).limit(1)).length) throw conflict()
						} else if ('number' in prior && 'number' in input.data && prior.number !== input.data.number) {
							await tx.update(flats).set({ floor: input.data.number, version: sql`${flats.version}+1` }).where(linked)
						} else if (!('number' in prior) && prior.title !== input.data.title) {
							await tx.update(flats).set({ section: input.data.title, version: sql`${flats.version}+1` }).where(linked)
						}
					}
					if (remove) await tx.delete(table).where(where)
					else await tx.update(table).set({ ...input.data, version: version + 1 }).where(where)
				} else {
					if (input.kind === 'feedSettings') await tx.insert(feedSettings).values(input.data)
					if (input.kind === 'unitGroups') await tx.insert(unitGroups).values(input.data)
					if (input.kind === 'unitTypes') await tx.insert(unitTypes).values(input.data)
					if (input.kind === 'unitStatuses') await tx.insert(unitStatuses).values(input.data)
					if (input.kind === 'unitFeatures') await tx.insert(unitFeatures).values(input.data)
					if (input.kind === 'complexes') await tx.insert(complexes).values(input.data)
					if (input.kind === 'completions') await tx.insert(completions).values(input.data)
					if (input.kind === 'estateSections') await tx.insert(estateSections).values(input.data)
					if (input.kind === 'floors') await tx.insert(floors).values(input.data)
				}
			} else if (input.kind === 'flats') {
				if (input.action === 'save') await validateUnits([input.data])
				const data = { ...input.data, unitTypeId: input.data.unitTypeId ?? null, unitStatusId: input.data.unitStatusId ?? null, cover: cover(input.data.image) }
				if (data.cover && !(await staff.canRead('media')))
					throw createError({ statusCode: 403 })
				const where = and(
					eq(flats.id, data.id),
					eq(flats.version, version ?? 0),
				)
				const rows
					= input.action === 'delete'
						? await tx.delete(flats).where(where).returning()
						: version
							? await tx
									.update(flats)
									.set({ ...data, version: version + 1 })
									.where(where)
									.returning()
							: await tx.insert(flats).values(data).returning()
				if (!rows.length) throw createError({ statusCode: 409 })
			} else {
				const data = input.data
				const where = and(
					eq(buildings.id, data.id),
					eq(buildings.version, version ?? 0),
				)
				const rows
					= input.action === 'delete'
						? await tx.delete(buildings).where(where).returning()
						: version
							? await tx
									.update(buildings)
									.set({ ...data, version: version + 1 })
									.where(where)
									.returning()
							: await tx.insert(buildings).values(data).returning()
				if (!rows.length) throw createError({ statusCode: 409 })
			}
			await log(String(input.data.id))
			return { ok: true }
		})
		.catch(async (error: unknown) => {
			const code = error instanceof Error ? (error.cause as { code?: string })?.code : null
			if (run && (error as { statusCode?: number })?.statusCode !== 403) {
				const conflict = code === '23505' || code === '23503' || (error as { statusCode?: number })?.statusCode === 409
				await db.insert(estateRuns).values({ ...run, error: conflict ? 'Конфликт версий, дубликат или неверная связь' : 'Ошибка обработки данных' })
			}
			if (
				error instanceof Error
				&& (error.cause as { code?: string })?.code === '23505'
			)
				throw createError({ statusCode: 409 })
			return handleMediaConflict(error)
		})
}
