import { defineEventHandler, getValidatedQuery } from 'h3'
import { offers, filters } from '../modules/estate'
import { flatExamples } from '../mocks/flats'

export default defineEventHandler(async event => {
	if (!process.env.DATABASE_URL) return flatExamples.map(item => ({ ...item, livingArea: 0, kitchenArea: 0, planoplan: '', compassAngle: 0, completion: null, building: 'Корпус ' + item.buildingId, complex: 'Берёзка', section: '', number: item.id, type: 'flat' }))
	return offers(await getValidatedQuery(event, filters.parse))
})
