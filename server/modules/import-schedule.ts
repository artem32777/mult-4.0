import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute } from 'node:path'
import { desc, eq } from 'drizzle-orm'
import { legacyCsv } from '../../shared/estate-csv'
import { db } from '../database'
import { estateRuns } from '../database/site'
import { estateCatalog } from './catalog'
import { estateSchema, saveEstate } from './save-estate'

export function intervalMinutes() {
	const file = process.env.ESTATE_IMPORT_CSV
	const minutes = Number(process.env.ESTATE_IMPORT_MINUTES ?? 60)
	return file && isAbsolute(file) && file.toLowerCase().endsWith('.csv') && Number.isInteger(minutes) && minutes >= 5 && minutes <= 1440 ? minutes : null
}

export async function syncEstate() {
	if (!intervalMinutes()) return
	const file = process.env.ESTATE_IMPORT_CSV!
	let fingerprint: string | undefined
	let input
	try {
		const before = await stat(file)
		if (!before.isFile() || before.size > 16 * 1024 * 1024) throw new Error('Invalid source')
		const contents = await readFile(file, 'utf8')
		const after = await stat(file)
		if (after.mtimeMs !== before.mtimeMs || before.size !== after.size) return
		fingerprint = createHash('sha256').update(contents).digest('hex')
		const [last] = await db.select().from(estateRuns).where(eq(estateRuns.actor, 'scheduler')).orderBy(desc(estateRuns.id)).limit(1)
		if (last?.fingerprint === fingerprint && !last.error) return
		const data = legacyCsv(contents, await estateCatalog())
		input = estateSchema.parse({ kind: 'import', source: 'csv', data })
	} catch {
		await db.insert(estateRuns).values({ actor: 'scheduler', source: 'csv', total: 0, fingerprint, error: 'Проверьте доступность и формат файла, корпуса и статусы' })
		return
	}
	return saveEstate(input, { user: { id: 'scheduler' }, canRead: async () => true }, fingerprint)
}
