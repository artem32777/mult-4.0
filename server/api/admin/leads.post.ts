import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database'
import { leads, changes } from '../../database/site'
import { requireAccess } from '../../auth/access'

const schema = z.object({ id: z.number().int(), version: z.number().int(), action: z.enum(['write', 'delete']), status: z.enum(['new', 'work', 'done']), note: z.string().max(5000) })
export default defineEventHandler(async event => {
	const { id, version, action, status, note } = await readValidatedBody(event, schema.parse)
	const { user } = await requireAccess(event, 'leads', action)
	return db.transaction(async tx => {
		const where = and(eq(leads.id, id), eq(leads.version, version))
		const rows = action === 'delete'
			? await tx.delete(leads).where(where).returning({ id: leads.id })
			: await tx.update(leads).set({ status, note, version: version + 1 }).where(where).returning({ id: leads.id })
		if (!rows.length) throw createError({ statusCode: 409 })
		await tx.insert(changes).values({ actor: user.id, resource: 'leads', record: String(id), action })
		return { ok: true }
	})
})
