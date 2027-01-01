import { db, pool } from '../../server/database'
import { restoreDirectories } from './content-directories'

try {
	console.log(await db.transaction(restoreDirectories))
} finally {
	await pool.end()
}
