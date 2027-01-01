import { defineEventHandler } from 'h3'
import { requireAccess } from '../../auth/access'
import { estateCatalog } from '../../modules/catalog'

export default defineEventHandler(async event => {
	await requireAccess(event, 'estate', 'read')
	return estateCatalog()
})
