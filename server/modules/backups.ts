import { join } from 'node:path'
import { sql } from 'drizzle-orm'
import { createError } from 'h3'
import { db } from '../database'
import { changes } from '../database/site'
import { archiveFolder, backup, listArchives } from './archive'

export function scheduleHour() {
	const value = process.env.BACKUP_HOUR_UTC
	return value && /^([01]?\d|2[0-3])$/.test(value) ? Number(value) : null
}

export async function makeArchive(actor?: string) {
	return db.transaction(async tx => {
		const lock = await tx.execute(sql`select pg_try_advisory_xact_lock(445413) as acquired`)
		if (!lock.rows[0]?.acquired) throw createError({ statusCode: 409 })
		const now = new Date()
		const last = (await listArchives())[0]
		if (!actor) {
			const hour = scheduleHour()
			if (hour === null || now.getUTCHours() < hour || last?.createdAt.slice(0, 10) === now.toISOString().slice(0, 10)) return
		} else if (last && now.getTime() - Date.parse(last.createdAt) < 60000) {
			throw createError({ statusCode: 429 })
		}
		const name = 'mult-' + now.toISOString().replaceAll(':', '-') + '.dump'
		try {
			await backup(join(archiveFolder(), name))
		} catch {
			throw createError({ statusCode: 503, statusMessage: 'Backup failed' })
		}
		await tx.insert(changes).values({ resource: 'backups', record: name, actor: actor || 'scheduler', action: 'backup' })
		return name
	})
}
