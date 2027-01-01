import {
	createError,
	defineEventHandler,
	getHeader,
	readValidatedBody,
} from 'h3'
import { leadSchema } from '../../shared/site'
import { offers } from '../modules/estate'
import { recordLead } from '../modules/leads'

export default defineEventHandler(async (event) => {
	if (Number(getHeader(event, 'content-length')) > 8192)
		throw createError({ statusCode: 413 })
	const { name, phone, unitId } = await readValidatedBody(
		event,
		leadSchema.parse,
	)
	const details: Record<string, string> = {}
	if (unitId) {
		const [unit] = await offers({ type: 'all', ids: [unitId] })
		if (!unit) throw createError({ statusCode: 404 })
		details.ID = unit.id
		details['Помещение'] = unit.title + ' № ' + (unit.number || unit.id)
		details['Адрес']
			= unit.complex + ', ' + unit.building + ', этаж ' + unit.floor
		details['Цена'] = unit.price.toLocaleString('ru-RU') + ' ₽'
	}
	return recordLead(event, {
		name,
		phone,
		form: 'callback',
		title: 'Заказать звонок',
		details,
		message: Object.entries(details)
			.map(([k, v]) => k + ': ' + v)
			.join('\n'),
	})
})
