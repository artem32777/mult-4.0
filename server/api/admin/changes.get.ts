import { defineEventHandler } from 'h3'
import { desc, eq } from 'drizzle-orm'
import { requireOwner } from '../../auth/access'
import { db } from '../../database'
import { changes } from '../../database/site'
import { user } from '../../database/schema'

export default defineEventHandler(async event => {
	await requireOwner(event)
	return db.select({ id: changes.id, actor: user.name, resource: changes.resource, record: changes.record, action: changes.action, createdAt: changes.createdAt })
		.from(changes).leftJoin(user, eq(changes.actor, user.id)).orderBy(desc(changes.id)).limit(200)
})
