import { defineEventHandler } from 'h3'
import { requireOwner } from '../../auth/access'
import { makeArchive } from '../../modules/backups'

export default defineEventHandler(async event => {
	const staff = await requireOwner(event)
	return { name: await makeArchive(staff.user.id) }
})
