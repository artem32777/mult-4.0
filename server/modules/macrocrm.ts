import { createHash } from 'node:crypto'

const tags = [
	'utm_source',
	'utm_medium',
	'utm_campaign',
	'utm_content',
	'utm_term',
]

export function leadSource(referrer?: string) {
	if (!referrer || !process.env.BETTER_AUTH_URL) return ''
	try {
		const url = new URL(referrer)
		if (url.origin !== new URL(process.env.BETTER_AUTH_URL).origin) return ''
		const clean = new URL(url.pathname, url.origin)
		if (clean.origin !== url.origin) return ''
		for (const key of tags) {
			const value = url.searchParams.get(key)
			if (value) clean.searchParams.set(key, value.slice(0, 200))
		}
		return clean.href.slice(0, 2048)
	} catch {
		return ''
	}
}

export interface Callback {
	name: string
	phone: string
	email?: string
	title: string
	message: string
	source: string
}

export function deliveryMode(phone: string) {
	if (process.env.MACROCRM_ENABLED !== 'true') return 'disabled'
	if (phone.replace(/\D/g, '').length < 10) return 'no_phone'
	return 'pending'
}

export async function sendCallback(
	input: Callback,
	request: typeof fetch = fetch,
) {
	const {
		MACROCRM_URL: base,
		MACROCRM_DOMAIN: domain,
		MACROCRM_SECRET: secret,
	} = process.env
	const mode = deliveryMode(input.phone)
	if (mode !== 'pending') return { delivery: mode } as const
	const failed = { delivery: 'failed' as const }
	if (!base || !domain || !secret) return failed
	const url = URL.parse(base)
	if (
		!url
		|| url.protocol !== 'https:'
		|| url.username
		|| url.password
		|| url.search
		|| url.hash
	)
		return failed
	const time = String(Math.floor(Date.now() / 1000))
	const token = createHash('md5')
		.update(domain + time + secret)
		.digest('hex')
	const phone = input.phone
		.replace(/\D/g, '')
		.replace(/^8(\d{10})$/, '7$1')
		.replace(/^7\d{10}$/, '+$&')
	const body = new URLSearchParams({
		domain,
		time,
		token,
		action: 'callback',
		name: input.name,
		phone,
		tags: input.title,
	})
	if (input.email) body.set('email', input.email)
	const message = [input.message, input.source && 'Страница: ' + input.source]
		.filter(Boolean)
		.join('\n')
	if (message) body.set('message', message)
	if (input.source) {
		const source = new URL(input.source)
		for (const key of tags) {
			const value = source.searchParams.get(key)
			if (value) body.set(key, value)
		}
	}
	try {
		const result = await request(
			base.replace(/\/+$/, '') + '/estate/request/',
			{
				method: 'POST',
				headers: { accept: 'application/json' },
				body,
				redirect: 'error',
				signal: AbortSignal.timeout(15000),
			},
		)
		const httpStatus = result.status
		if (!result.ok) return { ...failed, httpStatus }
		const data = await result.json()
		if (!data || typeof data !== 'object' || Array.isArray(data))
			return { delivery: 'unknown' as const, httpStatus }
		if (
			data.error
			&& !['false', '0'].includes(String(data.error).toLowerCase())
		)
			return { ...failed, httpStatus }
		const id = data.id ?? data.data?.id ?? data.estate?.id ?? data.request_id
		return {
			delivery: 'accepted' as const,
			httpStatus,
			remoteId: typeof id === 'string' || typeof id === 'number' ? String(id).slice(0, 200) : null,
		}
	} catch {
		return { delivery: 'unknown' as const }
	}
}
