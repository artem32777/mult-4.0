import { createError, getHeader, type H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import { authOrigins, getAuth, siteSlug } from './index'
import { db } from '../database'
import { member, organization } from '../database/schema'
import type { permissions } from '../../shared/admin'

export async function requireStaff(event: H3Event) {
	const api = getAuth().api
	const headers = event.headers
	const session = await api.getSession({ headers })
	if (!session) throw createError({ statusCode: 401 })

	const [staff] = await db.select({ role: member.role, organizationId: member.organizationId })
		.from(member).innerJoin(organization, eq(member.organizationId, organization.id))
		.where(and(eq(organization.slug, siteSlug), eq(member.userId, session.user.id)))
	if (!staff) throw createError({ statusCode: 403 })

	const { organizationId } = staff
	const roles = staff.role.split(',')
	if (!['GET', 'HEAD'].includes(event.method) && !authOrigins().includes(getHeader(event, 'origin') ?? ''))
		throw createError({ statusCode: 403 })
	const canRead = async (resource: keyof typeof permissions, action = 'read') => {
		const result = await api.hasPermission({ headers, body: { organizationId, permissions: { [resource]: [action] } } })
		return result.success
	}
	return { api, headers, organizationId, roles, owner: roles.includes('owner'), user: session.user, canRead }
}

export async function requireOwner(event: H3Event) {
	const staff = await requireStaff(event)
	if (!staff.owner) throw createError({ statusCode: 403 })
	return staff
}

export async function requireAccess<R extends keyof typeof permissions>(event: H3Event, resource: R, action: typeof permissions[R][number]) {
	const staff = await requireStaff(event)
	if (!await staff.canRead(resource) || (action !== 'read' && !await staff.canRead(resource, action)))
		throw createError({ statusCode: 403 })
	return staff
}
