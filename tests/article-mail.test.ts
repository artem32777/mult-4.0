import assert from 'node:assert/strict'
import test from 'node:test'
import { articleText } from '../scripts/legacy/article'
import { mailMessage, sendNotification } from '../server/modules/mail'

test('Абзацы, переносы, списки и символы из старых новостей', () => {
	assert.equal(articleText('<p>До <span>мая</span><br>включительно</p>\n<ul><li>А</li> <li>Б</li></ul><p>&lt;3 &amp; 4</p>'),
		'До мая\nвключительно\n\n• А\n• Б\n\n<3 & 4')
})

test('Получатели скрыты. Отключённый SMTP и неполные настройки не создают соединение', async (t) => {
	const input = { name: 'Тест', phone: '123', title: 'Вопрос', message: '<p>текст</p>', source: '/news' }
	const args = [input, 'Заявка', ['a@example.org', 'b@example.org']] as const
	const env = { ...process.env }
	t.after(() => {
		process.env = env
	})
	assert.deepEqual(mailMessage(input, args[1], [...args[2]]), { subject: 'Заявка', bcc: args[2], text: 'Вопрос\nТест\n123\n<p>текст</p>\n/news' })
	process.env.SMTP_ENABLED = 'false'
	assert.equal(await sendNotification(input, args[1], [...args[2]]), 'disabled')
	process.env.SMTP_ENABLED = 'true'
	process.env.SMTP_HOST = ''
	assert.equal(await sendNotification(input, args[1], [...args[2]]), 'failed')
})
