import { defineEventHandler } from 'h3'
import { requireOwner } from '../../auth/access'

export default defineEventHandler(async (event) => {
	const { api, headers, organizationId } = await requireOwner(event)
	const roles = await api.listOrgRoles({ headers, query: { organizationId } })
	return roles.map(({ id, role, permission }) => ({ id, role, permission }))
})
