import { createError, defineEventHandler, getRequestURL, sendRedirect } from 'h3'
import { offers } from '../modules/estate'

export default defineEventHandler(async event => {
	if (!['GET', 'HEAD'].includes(event.method)) return
	const match = /^\/(kvartiry\/flat|kommerciya\/kommerciya)-(\d{1,12})(\/pdf)?\/?$/.exec(getRequestURL(event).pathname)
	if (!match || !process.env.DATABASE_URL) return
	const id = match[2]!
	const [unit] = await offers({ type: 'all', ids: [id] })
	if (!unit || (match[1]!.startsWith('kommer') && unit.type !== 'commercial')) throw createError({ statusCode: 404 })
	return sendRedirect(event, match[3] ? '/api/estate/' + id + '/pdf' : '/search?type=' + unit.type + '&unit=' + id, 302)
})
