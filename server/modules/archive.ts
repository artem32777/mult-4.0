import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createReadStream, createWriteStream } from 'node:fs'
import { link, mkdir, readdir, stat, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { Client } from 'pg'

function connection() {
	const url = new URL(process.env.DATABASE_URL!)
	const database = decodeURIComponent(url.pathname.slice(1))
	const user = decodeURIComponent(url.username)
	if (!['postgres:', 'postgresql:'].includes(url.protocol) || !database || !user || !url.hostname)
		throw new Error('Missing PostgreSQL configuration')
	const local = url.hostname === '127.0.0.1' && (url.port || '5432') === '5432' && user === 'mult'
	const compose = process.env.BACKUP_DRIVER === 'compose' || (!process.env.BACKUP_DRIVER && local && process.platform === 'win32')
	if (compose && !local) throw new Error('Compose driver requires the local mult database server')
	const env = { ...process.env, PGHOST: url.hostname, PGPORT: url.port || '5432',
		PGDATABASE: database, PGUSER: user, PGPASSWORD: decodeURIComponent(url.password),
		PGSSLMODE: url.searchParams.get('sslmode') || process.env.PGSSLMODE }
	return { compose, database, env }
}

export function archiveFolder() {
	const { database, env } = connection()
	const site = Buffer.from([env.PGHOST, env.PGPORT, database].join('/')).toString('base64url')
	return resolve(process.env.BACKUP_DIRECTORY || '.data/backups', site)
}

async function transfer(action: 'backup' | 'restore' | 'verify', file: string) {
	const { compose, database, env } = connection()
	const writing = action === 'backup'
	const program = writing ? 'pg_dump' : 'pg_restore'
	const args = writing
		? ['--format=custom', '--no-owner', '--no-privileges']
		: action === 'verify' ? ['--file=-'] : ['--no-owner', '--no-privileges', '--single-transaction', '--exit-on-error', '--dbname', database]
	if (compose && action !== 'verify') args.push('-U', env.PGUSER)
	if (compose && writing) args.push('--dbname', database)
	const cmd = compose ? ['compose', 'exec', '-T', 'db', program, ...args] : args
	const child = spawn(compose ? 'docker' : program, cmd, {
		env: compose ? process.env : env, windowsHide: true, timeout: 900000, stdio: 'pipe',
	})
	child.stderr.resume()
	if (!writing) child.stdout.resume()
	else child.stdin.end()
	const exit = once(child, 'close')
	try {
		const [result] = await Promise.all([
			exit,
			writing
				? pipeline(child.stdout, createWriteStream(file, { flags: 'wx', mode: 0o600 }))
				: pipeline(createReadStream(file), child.stdin),
		])
		if (result[0] !== 0) throw new Error(program + ' failed')
	} catch (error) {
		child.kill()
		throw error
	}
}

export async function backup(target: string) {
	await mkdir(dirname(target), { recursive: true, mode: 0o700 })
	const temporary = target + '.' + randomUUID() + '.dump.part'
	try {
		await transfer('backup', temporary)
		await transfer('verify', temporary)
		await link(temporary, target)
	} finally {
		await unlink(temporary).catch(() => undefined)
	}
}

export async function restore(file: string) {
	const client = new Client({ connectionString: process.env.DATABASE_URL })
	await client.connect()
	try {
		const result = await client.query('SELECT 1 FROM pg_tables WHERE schemaname NOT IN (\'pg_catalog\', \'information_schema\') LIMIT 1')
		if (result.rowCount) throw new Error('Restore requires an empty database')
		await transfer('restore', file)
	} finally {
		await client.end()
	}
}

export async function listArchives() {
	const folder = archiveFolder()
	const files = await readdir(folder, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
		if (error.code === 'ENOENT') return []
		throw error
	})
	const names = files.filter(f => f.isFile() && /^mult-[0-9T.Z-]+\.dump$/.test(f.name)).map(f => f.name).sort().reverse()
	return Promise.all(names.map(async name => {
		const { size, mtime } = await stat(join(folder, name))
		return { name, size, createdAt: mtime.toISOString() }
	}))
}
