import assert from 'node:assert/strict'
import { test } from 'node:test'
import { legacyCsv } from '../layers/admin/app/modules/content/legacyCsv'

const estate = {
	buildings: [{ id: 1, title: 'Корпус 5', complex: 'Берёзка' }],
	flats: [
		{ id: '14', externalId: 'a', version: 7, image: '/images/flat-plan.png' },
	],
}
const line
	= 'a;101;42,3;30;9;2;Свободно;5 000 000;Берёзка;5;А;3;Квартиры;"Два; окна";;https://example.test/plan;Балкон, Отделка;;0'
test('CSV сохраняет ID, версию и план, разбирает кавычки и десятичную запятую', () => {
	const row = legacyCsv('\ufeff' + line, estate).flats[0]!
	assert.equal(row.id, '14')
	assert.equal(row.version, 7)
	assert.equal(row.image, estate.flats[0]!.image)
	assert.equal(row.area, 42.3)
	assert.equal(row.livingArea, 30)
	assert.equal(row.kitchenArea, 9)
	assert.equal(row.compassAngle, 0)
	const fromFile = legacyCsv(line.replace('окна";;', 'окна";31.12.2028;').replace(';;0', ';tour-1;90'), estate)
	assert.equal(fromFile.flats[0]?.planoplan, 'tour-1')
	assert.equal(fromFile.floors[0]?.number, 3)
	assert.equal(fromFile.estateSections[0]?.title, 'А')
	assert.equal(fromFile.completions[0]?.eventDate, '2028-12-31')
	assert.equal(fromFile.buildings[0]?.completionId, fromFile.completions[0]?.id)
	assert.equal(row.price, 5000000)
	assert.equal(row.title, 'Два; окна')
	assert.deepEqual(row.features, ['Балкон', 'Отделка'])
	assert.equal(row.status, 'available')
	assert.equal(
		legacyCsv(line.replace('a;', 'b;'), estate).flats[0]!.version,
		0,
	)
})
test('CSV прерывает импорт при конфликте, неизвестном корпусе или статусе', () => {
	assert.throws(() => legacyCsv(line + '\n' + line, estate), /повтор/)
	assert.throws(
		() => legacyCsv(line.replace('Берёзка', 'Другой'), estate),
		/корпус/,
	)
	assert.throws(
		() => legacyCsv(line.replace('Свободно', 'Непонятно'), estate),
		/status/,
	)
})
