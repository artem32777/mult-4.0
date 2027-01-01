import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	flatRow,
	legacyXml,
} from '../layers/admin/app/modules/content/legacyXml'
import { importRows } from '../layers/admin/app/modules/content/legacyCsv'

const estate = {
	buildings: [{ id: 5, title: 'Корпус 3', complex: 'ЖК' }],
	flats: [],
}
const fields = new Map(
	Object.entries({
		ID: 'new-10',
		Num: '51',
		Housing: '3',
		RoomsCount: '1',
		Design: 'Студия',
		FlatType: 'Квартира',
		Floor: '5',
		SquareTotal: '24,55',
		PriceTotal: '3100000',
		StateBase: 'Забронировано',
		Finishing: 'Чистовая',
	}),
)
test('Элемент Flat преобразуется в студию с отделкой, ценой и бронью', () => {
	const row = flatRow(fields, estate, 0)
	const unit = importRows([row], estate).flats[0]!
	assert.equal(unit.buildingId, 5)
	assert.equal(unit.status, 'reserved')
	assert.equal(unit.rooms, 0)
	assert.equal(unit.area, 24.55)
	assert.equal(unit.number, '51')
	assert.equal(unit.price, 3100000)
	assert.deepEqual(unit.features, ['Чистовая', 'Студия'])
})
test('XML не допускает неоднозначный корпус и DTD', () => {
	assert.throws(
		() =>
			flatRow(
				fields,
				{ ...estate, buildings: [...estate.buildings, ...estate.buildings] },
				0,
			),
		/Housing/,
	)
	assert.throws(() => legacyXml('<!DOCTYPE root><root/>', estate), /DTD/)
})
