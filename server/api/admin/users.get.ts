import { createError, defineEventHandler } from 'h3'
import { eq } from 'drizzle-orm'
import { requireStaff } from '../../auth/access'
import { db } from '../../database'
import { member } from '../../database/schema'

export default defineEventHandler(async (event) => {
	const { organizationId, canRead } = await requireStaff(event)
	if (!await canRead('users')) throw createError({ statusCode: 403 })
	return db.query.member.findMany({
		where: eq(member.organizationId, organizationId),
		columns: { id: true, role: true },
		with: { user: { columns: { name: true, email: true, banned: true } } },
		orderBy: member.createdAt,
	})
})
