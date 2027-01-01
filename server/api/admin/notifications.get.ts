import { defineEventHandler, setResponseHeader } from 'h3'
import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { notifications, entries } from '../../database/site'
import { requireOwner } from '../../auth/access'

export default defineEventHandler(async event => {
	await requireOwner(event)
	setResponseHeader(event, 'Cache-Control', 'no-store')
	const forms = await db.select().from(entries).where(eq(entries.kind, 'forms')).orderBy(entries.position, entries.id)
	const rules = await db.select().from(notifications)
	return {
		enabled: process.env.SMTP_ENABLED === 'true',
		crm: process.env.MACROCRM_ENABLED === 'true',
		forms: [{ id: 0, title: 'Заказать звонок' }, ...forms.map(f => ({ id: f.id, title: String(f.data.title) }))].map(form => {
			const rule = rules.find(r => r.formId === form.id)
			return { title: form.title, formId: form.id, subject: rule?.subject ?? form.title, active: rule?.active ?? false,
				recipients: rule?.recipients ?? [], version: rule?.version ?? 0 }
		}),
	}
})
