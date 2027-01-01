import { and, eq, gt, sql } from 'drizzle-orm'
import { getHeader, type H3Event } from 'h3'
import { db } from '../database'
import { sendNotification } from './mail'
import { leads, notifications, entries } from '../database/site'
import {
	deliveryMode,
	leadSource,
	sendCallback,
	type Callback,
} from './macrocrm'

export async function recordLead(
	event: H3Event,
	input: Omit<Callback, 'source'> & {
		form: string
		details: Record<string, string>
	},
) {
	const source = leadSource(getHeader(event, 'referer'))
	const { name, phone, form, details } = input
	const delivery = deliveryMode(phone)
	const [rule] = process.env.SMTP_ENABLED === 'true'
		? await db.select({ subject: notifications.subject, recipients: notifications.recipients }).from(notifications)
				.leftJoin(entries, eq(entries.id, notifications.formId))
				.where(and(eq(notifications.active, true), form === 'callback' ? eq(notifications.formId, 0) : and(eq(entries.kind, 'forms'), eq(entries.key, form))))
		: []
	const lead = await db.transaction(async (tx) => {
		if (phone) {
			await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${phone}))`)
			const duplicate = await tx
				.select({ id: leads.id })
				.from(leads)
				.where(
					and(
						eq(leads.phone, phone),
						eq(leads.form, form),
						eq(leads.details, details),
						gt(leads.createdAt, sql`now() - interval '1 minute'`),
					),
				)
				.limit(1)
			if (duplicate.length) return
		}
		const [row] = await tx
			.insert(leads)
			.values({ form, details, name, phone, source, delivery, mailDelivery: rule ? 'pending' : 'disabled' })
			.returning({ id: leads.id })
		return row
	})
	// Persist first. A timeout does not establish whether the CRM accepted the request.
	if (lead) await Promise.all([
		delivery === 'pending' && sendCallback({ ...input, source }).then(result => db.update(leads).set(result).where(eq(leads.id, lead.id))),
		rule && sendNotification({ ...input, source }, rule.subject, rule.recipients)
			.then(mailDelivery => db.update(leads).set({ mailDelivery }).where(eq(leads.id, lead.id))),
	])
	return { ok: true }
}
