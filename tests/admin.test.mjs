import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'

const base = process.env.BETTER_AUTH_URL

function client() {
	let cookie = ''
	return async (path, body, expected = 200, method = body ? 'POST' : 'GET') => {
		const multipart = body instanceof FormData
		const response = await fetch(`${base}/api/${path}`, {
			method,
			headers: { cookie, origin: base, ...multipart ? {} : { 'content-type': 'application/json' } },
			body: multipart ? body : body ? JSON.stringify(body) : undefined,
			redirect: 'error',
		})
		assert.equal(response.status, expected, path)
		if (response.headers.has('set-cookie')) {
			cookie = response.headers.getSetCookie().map(s => s.split(';')[0]).join('; ')
		}
		return response.json()
	}
}

test('Админка применяет изменения прав к открытой сессии', async () => {
	assert.equal(process.env.ADMIN_TEST_DB, 'disposable', 'Use a disposable test instance')
	assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
	const owner = client()
	const staff = client()
	const role = 'редактор-' + randomUUID()
	const secondRole = 'news-' + randomUUID()
	const email = randomUUID() + '@example.test'
	const password = randomUUID()
	await owner('auth/me', null, 401)
	await owner('auth/sign-up/email', {}, 404)
	await owner('auth/sign-in/email', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
	assert.equal((await owner('auth/me')).owner, true)
	await owner('admin/roles', { role, permission: { news: ['read'] } })
	const { id } = (await owner('admin/roles')).find(r => r.role === role)
	await owner('admin/users', { email, name: 'Test', password, roles: [role] })
	await staff('auth/sign-in/email', { email, password })
	assert.equal((await staff('auth/me')).canReadNews, true)
	await staff('admin/news')
	await staff('admin/users', null, 403)
	await staff('admin/roles', null, 403)
	await staff('admin/roles', { role, permission: {} }, 403)
	await staff('admin/media', null, 403)
	await staff('admin/backups', null, 403)
	await staff('admin/imports', null, 403)
	await staff('admin/notifications', null, 403)
	await staff('admin/notifications', {}, 403)
	await staff('admin/backups', {}, 403)
	await owner('admin/backups')
	const file = new FormData()
	file.append('image', new Blob(['invalid']), 'invalid.jpg')
	await owner('admin/media', file, 415)
	file.set('image', new Blob([await readFile('public/images/utp-01.jpg')]), 'cover.jpg')
	const { id: imageId } = await owner('admin/media', file)
	const image = await fetch(base + '/api/media/' + imageId)
	assert.equal(image.headers.get('content-type'), 'image/webp')
	assert.equal(Buffer.from(await image.arrayBuffer()).toString('ascii', 8, 12), 'WEBP')
	const title = randomUUID()
	const draft = {
		action: 'save', category: 'Новости', title, slug: title, body: 'Текст новости',
		imageId, published: false, publishAt: new Date(Date.now() - 60000).toISOString(),
	}
	await staff('admin/news', draft, 403)
	await owner('admin/roles', { role, id, permission: { news: ['read', 'write'], media: ['read'] } })
	await staff('admin/media', file, 403)
	const { id: articleId } = await staff('admin/news', draft)
	assert.equal((await owner('admin/media')).find(item => item.id === imageId)?.used, 1)
	const detail = 'pages/resolve?path=/novosti-' + title
	await owner(detail, null, 404)
	await owner('admin/news', draft, 409)
	const current = { id: articleId, version: 1 }
	const change = { ...draft, current, published: true }
	const visible = async () => (await owner('news')).some(item => item.title === title)
	assert.equal(await visible(), false)
	await staff('admin/news', change, 403)
	await owner('admin/media/' + imageId, null, 409, 'DELETE')
	await owner('admin/news', { ...change, publishAt: new Date(Date.now() + 86400000).toISOString() })
	assert.equal(await visible(), false)
	await owner('admin/news', change, 409)
	current.version++
	await owner('admin/news', change)
	assert.equal(await visible(), true)
	assert.equal((await owner(detail)).head.title, title)
	await owner('pages/resolve?path=/akcii-' + title, null, 404)
	const page = await owner('pages/resolve?path=/')
	assert.ok(page.sections.find(section => section.name === 'NewsPreview').content.posts.some(item => item.title === title))
	current.version++
	await staff('admin/news', { ...draft, current }, 403)
	await staff('admin/news', { action: 'delete', ...current }, 403)
	await owner('admin/news', { ...change, publishAt: new Date(Date.now() - 60000).toISOString(), expireAt: new Date(Date.now() - 1000).toISOString() })
	current.version++
	await owner(detail, null, 404)
	assert.equal(await visible(), false)
	await owner('admin/news', { action: 'delete', ...current })
	const events = (await owner('admin/changes')).filter(row => row.resource === 'news' && row.record === String(articleId))
	assert.deepEqual(events.map(row => row.action), ['delete', 'save', 'save', 'save', 'save'])
	assert.equal(await visible(), false)
	await owner('admin/media/' + imageId, null, 200, 'DELETE')
	await owner('admin/roles', { role, id, permission: { users: ['read'] } })
	await staff('admin/news', null, 403)
	const { id: memberId } = (await staff('admin/users')).find(m => m.user.email === email)
	await owner('admin/roles', { role: secondRole, permission: { news: ['read'] } })
	await owner('admin/users', { memberId, roles: [role, secondRole] })
	await staff('admin/users')
	await staff('admin/news')
	await owner('admin/users', { memberId, roles: ['owner'] }, 400)
	const target = 'admin/users/' + memberId
	const self = (await owner('admin/users')).find(m => m.user.email === process.env.ADMIN_EMAIL)
	await owner('admin/users/' + self.id, { action: 'ban' }, 403)
	await staff(target, { action: 'ban' }, 403)
	await owner('admin/roles/' + id, null, 409, 'DELETE')
	await owner(target, { action: 'revoke' })
	await staff('auth/me', null, 401)
	await staff('auth/sign-in/email', { email, password })
	await owner(target, { action: 'ban' })
	await staff('auth/me', null, 401)
	await staff('auth/sign-in/email', { email, password }, 403)
	await owner(target, { action: 'unban' })
	await staff('auth/sign-in/email', { email, password })
	const replacement = randomUUID()
	await owner(target, { action: 'profile', name: 'Редактор', password: replacement })
	await staff('auth/me', null, 401)
	await staff('auth/sign-in/email', { email, password }, 401)
	await staff('auth/sign-in/email', { email, password: replacement })
	await owner('admin/users', { memberId, roles: [] })
	await owner('admin/roles/' + id, null, 200, 'DELETE')
	await staff('admin/users', null, 403)
	await staff('admin/news', null, 403)
	await staff('auth/sign-out', {})
	await staff('auth/me', null, 401)
})

test('Контент, заявки, документы, подборки и недвижимость', async () => {
	assert.equal(process.env.ADMIN_TEST_DB, 'disposable')
	assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
	const owner = client()
	const guest = client()
	await owner('auth/sign-in/email', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
	const tag = randomUUID()
	const create = async (kind, data) => {
		const input = { kind, action: 'save', active: true, position: 999, data }
		const { id } = await owner('admin/entries', input)
		return { ...input, id, version: 1 }
	}
	await guest('admin/entries?kind=pages', null, 401)
	await guest('admin/estate', null, 401)
	await guest('admin/leads', null, 401)
	await guest('callback', { name: 'Q', phone: '123' }, 400)
	const digits = String(Date.now()).slice(-7)
	const body = { name: 'Тест ' + tag, phone: '+7 (999) ' + digits.slice(0, 3) + '-' + digits.slice(3, 5) + '-' + digits.slice(5) }
	await guest('callback', body)
	await guest('callback', body)
	const results = (await owner('admin/leads')).filter(r => r.name === body.name)
	assert.equal(results.length, 1)
	assert.equal(results[0].delivery, 'disabled')
	await owner('admin/leads', { ...results[0], action: 'write', status: 'done' })
	await owner('admin/leads', { ...results[0], action: 'write', status: 'new' }, 409)
	await owner('admin/leads', { ...results[0], action: 'delete', version: 2 })
	const form = await create('forms', { title: tag, slug: tag, fields: [{ key: 'email', type: 'email', title: 'Email', required: true }] })
	const notify = { formId: form.id, subject: 'Письмо', recipients: ['owner@example.test'], version: 0, active: true }
	assert.equal((await owner('admin/notifications')).enabled, false)
	await owner('admin/notifications', notify)
	await owner('admin/notifications', notify, 409)
	assert.equal(JSON.stringify(await guest('forms/' + tag)).includes('owner@example.test'), false)
	await guest('forms/' + tag, { email: 'invalid' }, 400)
	await guest('forms/' + tag, { email: 'test@example.test' })
	const lead = (await owner('admin/leads')).find(r => r.form === tag)
	assert.equal(lead.details.email, 'test@example.test')
	assert.equal(lead.mailDelivery, 'disabled')
	await owner('admin/leads', { ...lead, action: 'delete' })
	const page = await create('pages', { path: '/' + tag, head: { lang: 'ru', title: tag }, sections: [{ name: 'TextSection', id: 'intro', settings: {}, content: { title: tag, text: 'Текст' } }] })
	assert.equal((await guest('pages/resolve?path=/' + tag)).head.title, tag)
	await owner('admin/entries', { ...page, data: { ...page.data, sections: [{ name: 'TextSection', id: 'x', settings: { innerHTML: 'bad' }, content: {} }] } }, 400)
	await owner('admin/entries', { ...page, active: false })
	await guest('pages/resolve?path=/' + tag, null, 404)
	await owner('admin/entries', page, 409)
	page.version++
	const album = await create('albums', { title: tag, year: '2026', building: '1', photos: ['/images/utp-01.jpg'], videos: ['/video/' + tag] })
	assert.ok((await guest('progress')).albums.some(a => a.title === tag && a.videos.includes('/video/' + tag)))
	const card = await create('flatBlocks', { title: tag, area: '36 м²', floor: '4', price: 'По запросу', planoplan: '', typical: true, images: [], features: [] })
	const featured = async () => (await guest('pages/resolve?path=/')).sections.find(s => s.name === 'ApartmentCollections').content.typicalFlats.some(item => item.title === tag)
	assert.equal(await featured(), true)
	await owner('admin/entries', { ...card, active: false })
	card.version++
	assert.equal(await featured(), false)
	const house = Date.now() % 1000000000 + 100000
	await owner('admin/estate', { kind: 'buildings', action: 'save', data: { id: house, title: tag, complex: 'ЖК', active: true } })
	const unit = { id: tag, title: 'Студия', area: 27, price: 2000000, floor: 7, buildingId: house, rooms: 0, section: 'А', features: ['Отделка'], status: 'available', image: '/images/flat-plan.png' }
	await owner('admin/estate', { kind: 'flats', action: 'save', data: unit })
	await guest('callback', { ...body, unitId: tag })
	await guest('callback', { ...body, unitId: tag })
	const linked = (await owner('admin/leads')).filter(r => r.details.ID === tag)
	assert.equal(linked.length, 1)
	assert.equal(linked[0].details['Помещение'], 'Студия № ' + tag)
	await owner('admin/leads', { ...linked[0], action: 'delete' })
	const batch = { kind: 'import', data: { buildings: [], flats: [
		{ ...unit, id: tag + '-second', version: 0 },
		{ ...unit, version: 99 },
	] } }
	await owner('admin/estate', batch, 409)
	assert.equal((await guest('flats?ids=' + tag + '-second')).length, 0)
	await owner('admin/estate', { kind: 'import', data: { buildings: [], flats: [unit, unit] } }, 409)
	const query = 'flats?buildingId=' + house + '&rooms=0&features=' + encodeURIComponent('Отделка')
	assert.equal((await guest(query)).length, 1)
	const { id: selection } = await guest('selections', { ids: [tag] })
	assert.deepEqual((await guest('selections/' + selection)).ids, [tag])
	const pdf = await fetch(base + '/api/estate/' + tag + '/pdf')
	assert.equal(pdf.status, 200)
	const file = new FormData()
	file.append('file', await pdf.blob(), 'offer.pdf')
	const { href } = await owner('admin/documents', file)
	assert.equal((await fetch(base + href)).status, 404)
	const group = await create('documentGroups', { title: tag })
	const category = await create('documentCategories', { title: tag, groupId: group.id })
	const doc = await create('documents', { categoryId: category.id, title: tag, href, date: '2026-01-01' })
	await owner('admin/entries', { ...group, action: 'delete' }, 409)
	await owner('admin/entries', { ...category, action: 'delete' }, 409)
	assert.equal((await fetch(base + href)).status, 200)
	await owner('admin/entries', { ...group, active: false })
	group.version++
	assert.equal((await fetch(base + href)).status, 404)
	await owner('admin/entries', group)
	group.version++
	const menu = await create('menu', { label: tag, href: '/', device: 'mobile', children: [{ label: 'Раздел', href: '/news', children: [{ label: 'Якорь', href: '/#contact' }] }] })
	const nav = (await guest('home')).header.menuItems.find(item => item.label === tag)
	assert.equal(nav.children[0].children[0].href, '/#contact')
	await owner('admin/entries', { ...menu, data: { ...menu.data, children: [{ label: 'bad', href: 'javascript:alert(1)' }] } }, 400)
	assert.equal((await fetch(base + href)).status, 200)
	await owner('admin/estate', { kind: 'flats', action: 'save', data: { ...unit, status: 'sold' }, version: 1 })
	await guest('callback', { ...body, unitId: tag }, 404)
	assert.equal((await guest(query)).length, 0)
	assert.equal((await fetch(base + '/api/estate/' + tag + '/pdf')).status, 404)
	await owner('admin/estate', { kind: 'flats', action: 'delete', data: unit, version: 2 })
	await owner('admin/estate', { kind: 'buildings', action: 'delete', data: { id: house, title: tag, complex: 'ЖК', active: true }, version: 1 })
	for (const row of [page, form, album, doc, category, group, menu, card]) await owner('admin/entries', { ...row, action: 'delete' })
	assert.equal((await fetch(base + href)).status, 404)
	assert.ok((await owner('admin/changes')).length > 0)
})

test('Иерархия недвижимости, публикация, версии и защита связей', async () => {
	assert.equal(process.env.ADMIN_TEST_DB, 'disposable')
	assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname))
	const owner = client()
	await owner('auth/sign-in/email', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
	const id = Date.now() % 1000000000 + 100000
	const tag = randomUUID()
	const item = { id, title: tag, active: true }
	const save = (kind, data, version, status = 200) => owner('admin/estate', { kind, data, version, action: 'save' }, status)
	const remove = (kind, data, version, status = 200) => owner('admin/estate', { kind, data, version, action: 'delete' }, status)
	const date = { ...item, eventDate: '2027-01-31' }
	const house = { ...item, complex: tag, completionId: id }
	const section = { ...item, buildingId: id }
	const floor = { ...section, number: 8 }
	const unit = { id: tag, title: tag, buildingId: id, section: tag, floor: 8, rooms: 1, area: 32, price: 100, features: [], image: '', status: 'available' }
	await save('complexes', item)
	await save('completions', date)
	await save('buildings', house)
	await save('estateSections', section)
	await save('floors', floor)
	const unitGroup = { ...item, type: 'flat', slug: 'test', living: true }
	const unitType = { ...item, typeGroupId: id, slug: 'one', shortTitle: '1к', rooms: 1 }
	const unitState = { ...item, status: 'available', color: '#333333', hidePrice: false, additionalText: '' }
	await save('unitGroups', unitGroup)
	await save('unitTypes', unitType)
	await save('unitStatuses', unitState)
	await save('unitFeatures', item)
	await save('flats', { ...unit, unitTypeId: id, unitStatusId: id, features: [tag] })
	await remove('unitGroups', unitGroup, 1, 409)
	await remove('unitStatuses', unitState, 1, 409)
	await remove('unitFeatures', item, 1, 409)
	const list = () => client()('flats?buildingId=' + id)
	assert.equal((await list()).length, 1)
	await save('unitStatuses', { ...unitState, hidePrice: true }, 1)
	assert.equal((await list()).length, 0)
	await save('unitStatuses', unitState, 2)
	await save('unitFeatures', { ...item, active: false }, 1)
	assert.deepEqual((await list())[0].features, [])
	for (const [kind, data] of Object.entries({ complexes: item, completions: date, estateSections: section, floors: floor })) {
		await remove(kind, data, 1, 409)
	}
	await save('floors', { ...floor, active: false }, 1)
	assert.equal((await list()).length, 0)
	await save('floors', floor, 1, 409)
	await save('floors', { ...floor, number: 9 }, 2)
	await save('estateSections', { ...section, title: 'Б' }, 1)
	await save('complexes', { ...item, title: tag + '-2' }, 1)
	const [offer] = await list()
	assert.equal(offer.floor, 9)
	assert.equal(offer.section, 'Б')
	assert.equal(offer.complex, tag + '-2')
	const profile = { ...item, buildingId: id, city: 'Город', address: 'Дом & ЖК', latitude: 55, longitude: 38,
		developer: 'А <Б>', salesPhone: '+79999999999', siteUrl: 'https://example.test', storeys: 15,
		readyYear: 2028, readyQuarter: 4, complete: false, cianProject: '1', cianHouse: '2', cianDeveloper: '3',
		yandexProject: '1', yandexHouse: '2', domclickProject: '1', domclickHouse: '2', domclickDeveloper: '3' }
	await save('feedSettings', profile)
	for (const format of ['cian', 'yandex', 'domclick', 'cian-commercial', 'yandex-commercial', 'cian-parking']) {
		const response = await fetch(base + '/api/estate/feed?format=' + format)
		assert.equal(response.status, 200)
		const xml = await response.text()
		assert.match(xml, /^<\?xml/)
		assert.equal(xml.includes(tag), !format.includes('-'))
		if (!format.includes('-')) assert.ok(xml.includes('Дом &amp; ЖК'))
	}
	await remove('feedSettings', profile, 1)
	await remove('flats', unit, 3)
	await remove('unitTypes', unitType, 1)
	await remove('unitGroups', unitGroup, 1)
	await remove('unitFeatures', item, 2)
	await remove('unitStatuses', unitState, 3)
	await remove('floors', floor, 3)
	await remove('estateSections', section, 2)
	await remove('buildings', house, 2)
	await remove('completions', date, 1)
	await remove('complexes', item, 2)
	const snapshot = { complexes: [item], completions: [date], buildings: [house], estateSections: [section], floors: [floor], flats: [{ ...unit, version: 3 }] }
	const restore = (data, status) => owner('admin/estate', { kind: 'import', data }, status)
	await restore(snapshot, 200)
	assert.equal((await list()).length, 1)
	await restore({ ...snapshot, floors: [{ ...floor, number: 12 }] }, 409)
	const { rows: runs } = await owner('admin/imports')
	assert.ok(runs[0].error)
	assert.equal(runs[1].created, 1)
	assert.equal((await list())[0].floor, 8)
	await remove('flats', unit, 1)
	await remove('floors', floor, 1)
	await remove('estateSections', section, 1)
	await remove('buildings', house, 1)
	await remove('completions', date, 1)
	await remove('complexes', item, 1)
})
