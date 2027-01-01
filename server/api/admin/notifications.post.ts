import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database'
import { notifications, entries, changes } from '../../database/site'
import { requireOwner } from '../../auth/access'

const schema = z.object({
	formId: z.number().int().nonnegative(),
	version: z.number().int().nonnegative(),
	subject: z.string().trim().min(1).max(255).regex(/^[^\r\n]+$/),
	active: z.boolean(),
	recipients: z.array(z.string().trim().email().max(254)).max(25).transform(list => [...new Set(list)]),
}).refine(data => !data.active || data.recipients.length > 0)

export default defineEventHandler(async event => {
	const staff = await requireOwner(event)
	const { version, ...data } = await readValidatedBody(event, schema.parse)
	return db.transaction(async tx => {
		if (data.formId && !(await tx.select().from(entries).where(and(eq(entries.id, data.formId), eq(entries.kind, 'forms'))).for('share')).length)
			throw createError({ statusCode: 404 })
		const [result] = version
			? await tx.update(notifications).set({ ...data, version: version + 1 })
					.where(and(eq(notifications.formId, data.formId), eq(notifications.version, version))).returning()
			: await tx.insert(notifications).values(data).onConflictDoNothing().returning()
		if (!result) throw createError({ statusCode: 409 })
		await tx.insert(changes).values({ actor: staff.user.id, resource: 'notifications', record: String(data.formId), action: 'save' })
		return result
	})
})
