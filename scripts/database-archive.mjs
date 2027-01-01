import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { Client } from 'pg'

const [command, file] = process.argv.slice(2)
if (!process.env.DATABASE_URL || !['backup', 'restore'].includes(command) || !file)
	throw new Error('Specify DATABASE_URL, backup or restore and a .dump path')
const target = resolve(file)
const url = new URL(process.env.DATABASE_URL)
if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('PostgreSQL connection required')
const env = {
	...process.env, PGHOST: url.hostname, PGPORT: url.port || '5432',
	PGDATABASE: decodeURIComponent(url.pathname.slice(1)), PGUSER: decodeURIComponent(url.username),
	PGPASSWORD: decodeURIComponent(url.password),
}
if (!env.PGDATABASE || !env.PGUSER || !env.PGHOST) throw new Error('Missing database, host or user')
if (url.searchParams.has('sslmode')) env.PGSSLMODE = url.searchParams.get('sslmode')
const restoring = command === 'restore'
if (!restoring && existsSync(target)) throw new Error('Choose a new backup file')
if (restoring) {
	if (!existsSync(target)) throw new Error('Archive not found')
	const client = new Client({ connectionString: process.env.DATABASE_URL })
	await client.connect()
	try {
		const result = await client.query("SELECT 1 FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema') LIMIT 1")
		if (result.rowCount) throw new Error('Restore requires an empty database')
	}
	finally {
		await client.end()
	}
}
const child = spawn(restoring ? 'pg_restore' : 'pg_dump', restoring
	? ['--no-owner','--no-privileges','--single-transaction','--exit-on-error','--dbname',env.PGDATABASE,target]
	: ['--format=custom','--no-owner','--no-privileges','--file',target], { env, windowsHide: true, stdio: 'inherit' })
const [status] = await once(child, 'exit')
if (status !== 0) throw new Error(command + ' failed')
