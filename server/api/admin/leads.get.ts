import { defineEventHandler } from 'h3'
import { desc } from 'drizzle-orm'
import { db } from '../../database'
import { leads } from '../../database/site'
import { requireAccess } from '../../auth/access'

export default defineEventHandler(async event => {
	await requireAccess(event, 'leads', 'read')
	return db.select().from(leads).orderBy(desc(leads.id))
})
