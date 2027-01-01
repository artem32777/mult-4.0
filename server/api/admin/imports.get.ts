import { defineEventHandler } from 'h3'
import { desc, eq } from 'drizzle-orm'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { estateRuns } from '../../database/site'
import { user } from '../../database/schema'
import { intervalMinutes } from '../../modules/import-schedule'

export default defineEventHandler(async event => {
	await requireAccess(event, 'estate', 'import')
	const rows = await db.select({ id: estateRuns.id, source: estateRuns.source, createdAt: estateRuns.createdAt,
		created: estateRuns.created, updated: estateRuns.updated, total: estateRuns.total,
		error: estateRuns.error, author: user.name, actor: estateRuns.actor })
		.from(estateRuns).leftJoin(user, eq(user.id, estateRuns.actor)).orderBy(desc(estateRuns.id)).limit(100)
	return { rows, minutes: intervalMinutes() }
})
