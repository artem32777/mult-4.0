import { defineEventHandler, getValidatedQuery } from 'h3'
import { z } from 'zod'
import { sql, and, eq } from 'drizzle-orm'
import { db } from '../../database'
import { entries, sourceRows, floors } from '../../database/site'
import { offers } from '../../modules/estate'
import type { Data } from '../../../shared/site'

export default defineEventHandler(async (event) => {
	const { selector, node } = await getValidatedQuery(
		event,
		z.object({ selector: z.string().max(80).default('1'), node: z.string().max(80).optional() }).parse,
	)
	if (!process.env.DATABASE_URL) return []
	const rows = await db
		.select({ data: entries.data })
		.from(entries)
		.where(
			and(
				eq(entries.kind, 'visual'),
				eq(entries.active, true),
				sql`${entries.data}->>'selector'=${selector}`,
				node ? sql`${entries.data}->>'node'=${node}` : sql`${entries.data}->>'parent'=''`,
			),
		)
		.orderBy(entries.position, entries.id)
	const views = rows.map((row) => row.data as Data<'visual'>)
	if (node && !views.length) {
		const [step] = await db.select({ data: sourceRows.data }).from(sourceRows)
			.where(and(eq(sourceRows.kind, 'estate_visual_step_elements'), eq(sourceRows.sourceId, node)))
		if (step?.data.selector_id !== selector || step.data.step !== 'floor') return []
		const [floor] = await db.select().from(floors).where(eq(floors.id, Number(step.data.estate_model_id)))
		if (!floor) return []
		const type = ['2', '3', '5'].includes(selector) ? 'parking' : ['4', '8'].includes(selector) ? 'commercial' : selector === '7' ? 'storage' : 'flat'
		const units = await offers({ type, floor: floor.number, buildingId: floor.buildingId })
		return [{
			title: step.data.title ?? 'Этаж', selector, node, parent: step.data.parent_id ?? '', width: 0, height: 0, image: '', pointers: [],
			masks: units.map(u => ({ unit: true, target: u.id, path: '', title: u.title + ' № ' + (u.number || u.id) + ' · ' + u.area + ' м² · ' + u.price.toLocaleString('ru-RU') + ' ₽' })),
		}]
	}
	const ids = views.flatMap((v) => v.masks.filter((m) => m.unit).map((m) => m.target))
	const available = new Set(ids.length ? (await offers({ type: 'all', ids })).map((f) => f.id) : [])
	return views.map((v) => ({ ...v, masks: v.masks.filter((m) => !m.unit || available.has(m.target)) }))
})
