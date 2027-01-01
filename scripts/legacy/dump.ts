import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

export type Row = Record<string, string> & { id: string }

// Read mysqldump extended INSERT statements as data only. Never execute SQL from the dump.
export function readDump(filename: string) {
	const bytes = readFileSync(filename)
	const sql = (filename.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString('utf8')
	const tables = new Map<string, Row[]>()
	const escapes: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', 0: '\0', Z: '\x1a' }
	return (name: string): Row[] => {
		const table = '\x60ks_' + name + '\x60'
		if (tables.has(name)) return tables.get(name)!
		const columns = sql
			.split('CREATE TABLE ' + table)[1]
			?.split('ENGINE=')[0]
			?.split('\n')
			.filter((l) => l.trimStart().startsWith('\x60'))
			.map((l) => l.split('\x60')[1]!)
		if (!columns?.length) throw new Error('Missing schema: ' + name)
		const rows: Row[] = []
		const marker = 'INSERT INTO ' + table + ' VALUES '
		let i = 0
		while ((i = sql.indexOf(marker, i)) >= 0) {
			i += marker.length
			while (sql[i] === '(') {
				i++
				const row = {} as Row
				for (const column of columns) {
					let value = ''
					if (sql[i] === '\'') {
						i++
						while (i < sql.length) {
							const c = sql[i++]!
							if (c === '\'') {
								if (sql[i] !== '\'') break
								i++
							}
							if (c === '\\') {
								const next = sql[i++]!
								value += escapes[next] ?? next
							} else value += c
						}
					} else {
						const start = i
						while (i < sql.length && sql[i] !== ',' && sql[i] !== ')') i++
						value = sql.slice(start, i)
						if (value === 'NULL') value = ''
					}
					row[column] = value
					if (sql[i] !== ',' && sql[i] !== ')') throw new Error('Invalid row in ' + name + ' at ' + i)
					i++
				}
				if (sql[i - 1] !== ')') throw new Error('Unexpected column count: ' + name)
				rows.push(row)
				if (sql[i] !== ',') break
				i++
			}
			if (sql[i] !== ';') throw new Error('Incomplete statement: ' + name)
		}
		tables.set(name, rows)
		return rows
	}
}
