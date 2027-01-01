import { defineEventHandler, readValidatedBody } from 'h3'
import { requireAccess } from '../../auth/access'
import { saveEstate, estateSchema } from '../../modules/save-estate'

export default defineEventHandler(async (event) => {
	const input = await readValidatedBody(event, estateSchema.parse)
	const action
		= input.kind === 'import'
			? 'import'
			: input.action === 'save'
				? 'write'
				: 'delete'
	const staff = await requireAccess(event, 'estate', action)
	return saveEstate(input, staff)
})
