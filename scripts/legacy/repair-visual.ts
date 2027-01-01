import { and, eq } from 'drizzle-orm'
import { db, pool } from '../../server/database'
import { entries, sourceRows } from '../../server/database/site'
import { entrySchemas } from '../../shared/site'
import { visualTargets } from './visual'

if (!process.env.DATABASE_URL) throw new Error('Specify DATABASE_URL')
try {
	await db.transaction(async (tx) => {
		const steps = await tx
			.select({ data: sourceRows.data })
			.from(sourceRows)
			.where(eq(sourceRows.kind, 'estate_visual_step_elements'))
		const target = visualTargets(steps.map((r) => r.data))
		const rows = await tx
			.select()
			.from(entries)
			.where(and(eq(entries.kind, 'visual'), eq(entries.version, 1)))
			.for('update')
		let fixed = 0
		for (const row of rows) {
			const data = entrySchemas.visual.parse(row.data)
			if (
				!steps.some(
					(s) =>
						s.data.id === data.node && s.data.selector_id === data.selector,
				)
			)
				continue
			let changed = false
			for (const mask of data.masks) {
				if (mask.unit) continue
				const id = target(data.node, mask.target)
				if (id === mask.target) continue
				mask.target = id
				fixed++
				changed = true
			}
			if (changed)
				await tx
					.update(entries)
					.set({ data, version: row.version + 1 })
					.where(eq(entries.id, row.id))
		}
		console.log('Repaired visual links', fixed)
	})
} finally {
	await pool.end()
}
