import { resolve } from 'node:path'
import { backup, restore } from '../server/modules/archive'

const [command, file] = process.argv.slice(2)
if (!process.env.DATABASE_URL || !['backup', 'restore'].includes(command || '') || !file?.endsWith('.dump'))
	throw new Error('Specify DATABASE_URL, backup or restore and a .dump path')
if (command === 'backup') await backup(resolve(file))
else await restore(resolve(file))
