import { defineNitroPlugin } from 'nitropack/runtime'
import { makeArchive, scheduleHour } from '../modules/backups'

export default defineNitroPlugin(nitro => {
	if (!process.env.DATABASE_URL || scheduleHour() === null) return
	const run = () => makeArchive().catch(() => console.error('Scheduled database backup failed'))
	const timer = setInterval(run, 15 * 60 * 1000)
	timer.unref()
	nitro.hooks.hook('close', () => clearInterval(timer))
	void run()
})
