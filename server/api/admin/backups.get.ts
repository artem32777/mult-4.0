import { defineEventHandler, setResponseHeader } from 'h3'
import { requireOwner } from '../../auth/access'
import { listArchives } from '../../modules/archive'
import { scheduleHour } from '../../modules/backups'

export default defineEventHandler(async event => {
	await requireOwner(event)
	setResponseHeader(event, 'Cache-Control', 'no-store')
	return { archives: await listArchives(), hour: scheduleHour() }
})
