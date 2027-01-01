import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { z } from 'zod'
import { requireOwner } from '../../auth/access'
import { db } from '../../database'

const roles = z.array(z.string().min(1)).max(30)
const schema = z.union([
	z.object({ memberId: z.string().min(1), roles }).strict(),
	z.object({
		name: z.string().trim().min(1).max(100),
		email: z.string().trim().email().toLowerCase(),
		password: z.string().min(12).max(128),
		roles,
	}).strict(),
])

export default defineEventHandler(async (event) => {
	const { api, headers, organizationId } = await requireOwner(event)
	const input = await readValidatedBody(event, schema.parse)
	const available = await api.listOrgRoles({ headers, query: { organizationId } })
	if (input.roles.some(name => !available.some(r => r.role === name)))
		throw createError({ statusCode: 400 })
	const role = input.roles.length ? [...new Set(input.roles)] : ['member']
	if ('memberId' in input) {
		const target = await db.query.member.findFirst({
			where: (m, { eq, and }) => and(eq(m.id, input.memberId), eq(m.organizationId, organizationId)),
		})
		if (!target || target.role.split(',').includes('owner')) throw createError({ statusCode: 403 })
		await api.updateMemberRole({ headers, body: { organizationId, memberId: target.id, role } })
	} else {
		const { email, password, name } = input
		if (await db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, email) }))
			throw createError({ statusCode: 409 })
		const { user } = await api.createUser({ headers, body: { email, password, name } })
		try {
			await api.addMember({ body: { organizationId, userId: user.id, role } })
		} catch (error) {
			await api.removeUser({ headers, body: { userId: user.id } })
			throw error
		}
	}
	return { success: true }
})
