import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pool } from '../server/database'
import { syncEstate } from '../server/modules/import-schedule'

test('Планировщик CSV повторно не загружает тот же файл и не применяет часть ошибочного файла', async () => {
	assert.equal(process.env.ADMIN_TEST_DB, 'disposable')
	assert.equal(new URL(process.env.DATABASE_URL!).hostname, '127.0.0.1')
	const folder = await mkdtemp(join(tmpdir(), 'mult-import-'))
	const file = join(folder, 'estate.csv')
	process.env.ESTATE_IMPORT_CSV = file
	const code = randomUUID()
	const row = code + ';7;48;30;9;2;Свободно;5000000;Берёзка;1;А;3;Квартиры;Двухкомнатная;2029-01-01;;Балкон;test;40'
	const get = async () => (await pool.query('select price, version, kitchen_area from flats where external_id=$1', [code])).rows[0]
	try {
		await writeFile(file, row)
		await syncEstate()
		await syncEstate()
		assert.deepEqual(await get(), { price: 5000000, version: 1, kitchen_area: 9 })
		await writeFile(file, row.replace('5000000', '6000000') + '\n' + row)
		await syncEstate()
		assert.equal((await get()).version, 1)
		await writeFile(file, row.replace('5000000', '6000000'))
		await syncEstate()
		assert.deepEqual(await get(), { price: 6000000, version: 2, kitchen_area: 9 })
	} finally {
		await pool.end()
		await unlink(file)
		await rmdir(folder)
	}
})
