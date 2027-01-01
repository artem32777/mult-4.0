import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leadSource, sendCallback } from '../server/modules/macrocrm'

const url = 'https://site.example.test'
const input = {
	name: 'Тест',
	phone: '8 (999) 100-20-30',
	title: 'Заявка',
	message: 'Этаж 1',
	source: url + '/search?utm_medium=ads',
}
process.env.BETTER_AUTH_URL = url
process.env.MACROCRM_URL = 'https://macro.example.test'
process.env.MACROCRM_DOMAIN = 'site.example.test'
process.env.MACROCRM_SECRET = 'test-fixture'

test('Источник заявки содержит только путь сайта и UTM', () => {
	assert.equal(
		leadSource(url + '/search?secret=x&utm_medium=ads#anchor'),
		input.source,
	)
	assert.equal(leadSource('https://other.example.test/'), '')
})
test('Отключённая CRM и отсутствие телефона исключают отправку', async () => {
	let called = false
	const stub = async () => {
		called = true
		return Response.json({})
	}
	process.env.MACROCRM_ENABLED = 'false'
	assert.equal((await sendCallback(input, stub)).delivery, 'disabled')
	process.env.MACROCRM_ENABLED = 'true'
	assert.equal(
		(await sendCallback({ ...input, phone: '' }, stub)).delivery,
		'no_phone',
	)
	assert.equal(called, false)
})
test('Сериализация заявки и ответ CRM проверяются локально', async () => {
	process.env.MACROCRM_ENABLED = 'true'
	let captured: URLSearchParams | undefined
	const response = await sendCallback(input, async (target, options) => {
		assert.equal(target, 'https://macro.example.test/estate/request/')
		captured = options?.body as URLSearchParams
		return Response.json({ data: { id: 99 }, error: 'false' })
	})
	assert.deepEqual(response, {
		delivery: 'accepted',
		remoteId: '99',
		httpStatus: 200,
	})
	assert.equal(captured?.get('phone'), '+79991002030')
	assert.equal(captured?.get('utm_medium'), 'ads')
	assert.equal(captured?.get('action'), 'callback')
	assert.equal(captured?.has('secret'), false)
	assert.equal(
		(await sendCallback(input, async () => Response.json({ error: 'invalid' })))
			.delivery,
		'failed',
	)
	assert.equal(
		(await sendCallback(input, async () => new Response('', { status: 503 })))
			.delivery,
		'failed',
	)
	assert.equal(
		(
			await sendCallback(input, async () => {
				throw new Error('timeout')
			})
		).delivery,
		'unknown',
	)
})
