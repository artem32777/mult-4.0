import { createError, defineEventHandler, getHeader, readBody } from 'h3'
import { z } from 'zod'
import { activeForm } from '../../modules/forms'
import { recordLead } from '../../modules/leads'

export default defineEventHandler(async event => {
	if (Number(getHeader(event, 'content-length')) > 65536) throw createError({ statusCode: 413 })
	const form = await activeForm(event)
	const shape: Record<string, z.ZodTypeAny> = {}
	for (const field of form.fields) {
		const value = z.string().trim().min(1).max(field.type === 'textarea' ? 4000 : 250)
		const validated = field.type === 'email' ? value.email() : field.type === 'phone' ? value.regex(/^\+?[\d() -]{7,30}$/).refine(v => v.replace(/\D/g, '').length >= 7) : value
		shape[field.key] = field.required ? validated : validated.or(z.literal('')).optional()
	}
	const parsed = z.object(shape).strict().safeParse(await readBody(event))
	if (!parsed.success) throw createError({ statusCode: 400, data: parsed.error.issues.map(i => i.path[0]) })
	const values = parsed.data as Record<string, string>
	const phone = form.fields.find(f => f.type === 'phone')
	const name = form.fields.find(f => f.key === 'name' || (f.type === 'text' && /имя|зовут|name/i.test(f.title)))
	const email = form.fields.find(f => f.type === 'email')
	const message = form.fields.filter(f => f !== phone && f !== name && f !== email && values[f.key])
		.map(f => f.title + ': ' + values[f.key]).join('\n')
	return recordLead(event, { form: form.slug, title: form.title, details: values, message,
		name: (name && values[name.key]) || form.title, phone: (phone && values[phone.key]) || '', email: email && values[email.key] })
})
