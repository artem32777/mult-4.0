import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { z } from 'zod'
import { requireOwner } from '../../auth/access'
import { permissions } from '../../../shared/admin'

const schema = z.object({
	id: z.string().optional(),
	role: z.string().trim().toLowerCase().regex(/^[\p{L}\d][\p{L}\d _-]{0,49}$/u)
		.refine(name => !['owner', 'admin', 'member'].includes(name) && !(name in Object.prototype)),
	permission: z.object({
		news: z.array(z.enum(permissions.news)).max(4).optional(),
		media: z.array(z.enum(permissions.media)).max(3).optional(),
		users: z.array(z.literal('read')).max(1).optional(),
		content: z.array(z.enum(permissions.content)).max(3).optional(),
		pages: z.array(z.enum(permissions.pages)).max(3).optional(),
		leads: z.array(z.enum(permissions.leads)).max(3).optional(),
		estate: z.array(z.enum(permissions.estate)).max(4).optional(),
	}).strict(),
})

export default defineEventHandler(async (event) => {
	const { api, headers, organizationId } = await requireOwner(event)
	const { id, role, permission } = await readValidatedBody(event, schema.parse)
	const roles = await api.listOrgRoles({ headers, query: { organizationId } })
	if (id) {
		if (!roles.some(r => r.id === id && r.role === role)) throw createError({ statusCode: 404 })
		await api.updateOrgRole({ headers, body: { organizationId, roleId: id, data: { permission } } })
	} else {
		if (roles.some(r => r.role === role)) throw createError({ statusCode: 409 })
		await api.createOrgRole({ headers, body: { organizationId, role, permission } })
	}
	return { success: true }
})
