import { createError, defineEventHandler, getRouterParam } from 'h3'
import { requireOwner } from '../../../auth/access'
import { db } from '../../../database'
import { changes } from '../../../database/site'

export default defineEventHandler(async (event) => {
	const { api, headers, organizationId, user } = await requireOwner(event)
	const roleId = getRouterParam(event, 'id')!
	const roles = await api.listOrgRoles({ headers, query: { organizationId } })
	if (!roles.some((r) => r.id === roleId))
		throw createError({ statusCode: 404 })
	await api
		.deleteOrgRole({ headers, body: { organizationId, roleId } })
		.catch((error) => {
			if (error?.body?.code === 'ROLE_IS_ASSIGNED_TO_MEMBERS')
				throw createError({ statusCode: 409 })
			throw error
		})
	await db
		.insert(changes)
		.values({
			actor: user.id,
			resource: 'roles',
			record: roleId,
			action: 'delete',
		})
	return { ok: true }
})
