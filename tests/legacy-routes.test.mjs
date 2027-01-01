import assert from 'node:assert/strict'
import { test } from 'node:test'

const base = new URL(process.env.BETTER_AUTH_URL)
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname))
async function get(path, status = 200) {
	const target = new URL(path, base)
	assert.equal(target.origin, base.origin)
	const result = await fetch(target, { redirect: 'manual' })
	assert.equal(result.status, status, path)
	return result
}
test('Публичные материалы открываются по старым адресам', async () => {
	const items = await (await get('/api/news')).json()
	assert.ok(items.length)
	for (const article of items) {
		const html = await (await get(article.href)).text()
		assert.match(html, /og:title/)
		const page = await (await get('/api/pages/resolve?path=' + encodeURIComponent(article.href))).json()
		assert.equal(page.head.title, article.title)
	}
	await get('/novosti-absent-fixture-900009', 404)
})
test('Старые карточки помещений и PDF', async () => {
	for (const [type, prefix] of [['flat', '/kvartiry/flat-'], ['commercial', '/kommerciya/kommerciya-']]) {
		const [unit] = await (await get('/api/flats?type=' + type)).json()
		assert.ok(unit)
		const path = prefix + unit.id
		const redirect = await get(path, 302)
		const card = new URL(redirect.headers.get('location'), base)
		assert.equal(card.searchParams.get('unit'), unit.id)
		await get(card)
		const file = await get(path + '/pdf', 302)
		const pdf = await get(file.headers.get('location'))
		assert.match(pdf.headers.get('content-type'), /^application\/pdf/)
		assert.equal(Buffer.from(await pdf.arrayBuffer()).toString('ascii', 0, 4), '%PDF')
	}
	await get('/kvartiry/flat-99999999999', 404)
})
test('Выборщики и резервный список для отсутствующей схемы в sample_dev', async () => {
	for (const id of [1, 5, 7, 8, 11]) {
		const views = await (await get('/api/estate/visual?selector=' + id)).json()
		assert.ok(views[0]?.masks.length)
	}
	const [floor] = await (await get('/api/estate/visual?selector=1&node=22')).json()
	assert.ok(floor.masks.length)
	const available = new Set((await (await get('/api/flats')).json()).map(unit => unit.id))
	for (const mask of floor.masks) assert.ok(mask.unit && available.has(mask.target))
})
