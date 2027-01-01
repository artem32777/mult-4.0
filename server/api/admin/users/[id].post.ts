import {
	createError,
	defineEventHandler,
	getRouterParam,
	readValidatedBody,
} from 'h3'
import { z } from 'zod'
import { requireOwner } from '../../../auth/access'
import { db } from '../../../database'
import { changes } from '../../../database/site'

const schema = z.discriminatedUnion('action', [
	z.object({
		action: z.literal('profile'),
		name: z.string().trim().min(1).max(100),
		password: z.string().min(12).max(128).optional(),
	}),
	z.object({ action: z.literal('ban') }),
	z.object({ action: z.literal('unban') }),
	z.object({ action: z.literal('revoke') }),
])
export default defineEventHandler(async (event) => {
	const { api, headers, organizationId, user } = await requireOwner(event)
	const id = getRouterParam(event, 'id')!
	const target = await db.query.member.findFirst({
		where: (m, { and, eq }) =>
			and(eq(m.organizationId, organizationId), eq(m.id, id)),
	})
	if (
		!target
		|| target.userId === user.id
		|| target.role.split(',').includes('owner')
	)
		throw createError({ statusCode: 403 })
	const input = await readValidatedBody(event, schema.parse)
	const userId = target.userId
	switch (input.action) {
		case 'profile':
			await api.adminUpdateUser({
				headers,
				body: { userId, data: { name: input.name } },
			})
			if (input.password) {
				await api.setUserPassword({
					headers,
					body: { userId, newPassword: input.password },
				})
				await api.revokeUserSessions({ headers, body: { userId } })
			}
			break
		case 'ban':
			await api.banUser({ headers, body: { userId } })
			break
		case 'unban':
			await api.unbanUser({ headers, body: { userId } })
			break
		case 'revoke':
			await api.revokeUserSessions({ headers, body: { userId } })
			break
	}
	await db
		.insert(changes)
		.values({
			actor: user.id,
			resource: 'users',
			record: id,
			action: input.action,
		})
	return { ok: true }
})
