import { createTransport } from 'nodemailer'
import { z } from 'zod'
import type { Callback } from './macrocrm'

const config = z.object({
	SMTP_HOST: z.string().trim().min(1),
	SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
	SMTP_FROM: z.string().email(),
	SMTP_USER: z.string().min(1),
	SMTP_PASS: z.string().min(1),
})

export function mailMessage(input: Callback, subject: string, recipients: string[]) {
	return { subject, bcc: recipients, text: [input.title, input.name, input.phone, input.email, input.message, input.source].filter(Boolean).join('\n') }
}

export async function sendNotification(input: Callback, subject: string, recipients: string[]) {
	if (process.env.SMTP_ENABLED !== 'true') return 'disabled' as const
	const parsed = config.safeParse(process.env)
	if (!parsed.success) return 'failed' as const
	const c = parsed.data
	const transport = createTransport({
		host: c.SMTP_HOST, port: c.SMTP_PORT, secure: c.SMTP_PORT === 465, requireTLS: true,
		auth: { user: c.SMTP_USER, pass: c.SMTP_PASS },
		connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
		disableFileAccess: true, disableUrlAccess: true,
	})
	try {
		const result = await transport.sendMail({ from: c.SMTP_FROM, ...mailMessage(input, subject, recipients) })
		return result.rejected.length ? 'failed' as const : 'accepted' as const
	} catch {
		return 'unknown' as const
	} finally {
		transport.close()
	}
}
