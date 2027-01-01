import { defineNitroPlugin } from 'nitropack/runtime'
import { intervalMinutes, syncEstate } from '../modules/import-schedule'

export default defineNitroPlugin(nitro => {
	const minutes = intervalMinutes()
	if (!minutes || !process.env.DATABASE_URL) return
	let busy = false
	async function run() {
		if (busy) return
		busy = true
		try {
			await syncEstate()
		} catch {
			console.error('Scheduled estate import failed')
		} finally {
			busy = false
		}
	}
	const timer = setInterval(run, minutes * 60000)
	timer.unref()
	nitro.hooks.hook('close', () => clearInterval(timer))
	void run()
})
