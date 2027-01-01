import { and, eq, sql } from 'drizzle-orm'
import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { z } from 'zod'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { changes } from '../../database/site'
import { news } from '../../database/content'
import { handleMediaConflict } from '../../modules/media'

const key = z.object({ id: z.number().int().positive(), version: z.number().int().positive() })
const schema = z.discriminatedUnion('action', [
	key.extend({ action: z.literal('delete') }).strict(),
	z.object({
		action: z.literal('save'),
		current: key.optional(),
		category: z.enum(['Новости', 'Акции']),
		title: z.string().trim().min(1).max(255),
		slug: z.string().regex(/^[A-Za-z0-9_-]{1,200}$/).nullable().optional(),
		expireAt: z.string().datetime().transform(value => new Date(value)).nullable().optional(),
		body: z.string().trim().min(1).max(50000),
		imageId: z.string().uuid().nullable(),
		publishAt: z.string().datetime().transform(value => new Date(value)),
		published: z.boolean(),
	}).strict(),
])

export default defineEventHandler(async (event) => {
	const { canRead, user } = await requireAccess(event, 'news', 'read')
	const input = await readValidatedBody(event, schema.parse)
	const deleting = input.action === 'delete'
	if (!await canRead('news', deleting ? 'delete' : 'write')) throw createError({ statusCode: 403 })
	const current = deleting ? input : input.current
	const prior = current && await db.query.news.findFirst({ where: eq(news.id, current.id) })
	if (current && prior?.version !== current.version) throw createError({ statusCode: 409 })
	if ((prior?.published || (!deleting && input.published)) && !await canRead('news', 'publish'))
		throw createError({ statusCode: 403 })

	return db.transaction(async (tx) => {
		const log = (id: number) => tx.insert(changes).values({ resource: 'news', actor: user.id, record: String(id), action: input.action })
		if (deleting) {
			const removed = await tx.delete(news).where(and(eq(news.id, input.id), eq(news.version, input.version))).returning({ id: news.id })
			if (!removed.length) throw createError({ statusCode: 409 })
			await log(removed[0]!.id)
			return removed[0]
		}
		const { action: _action, current: existing, ...values } = input
		const end = values.expireAt === undefined ? prior?.expireAt : values.expireAt
		if (end && end <= values.publishAt) throw createError({ statusCode: 400 })
		if (values.imageId && values.imageId !== prior?.imageId && !await canRead('media')) throw createError({ statusCode: 403 })
		const rows = await (existing
			? tx.update(news).set({ ...values, version: sql`${news.version} + 1` })
					.where(and(eq(news.id, existing.id), eq(news.version, existing.version))).returning({ id: news.id })
			: tx.insert(news).values(values).returning({ id: news.id })).catch(error => {
			if (error?.cause?.code === '23505') throw createError({ statusCode: 409 })
			return handleMediaConflict(error)
		})
		if (!rows.length) throw createError({ statusCode: 409 })
		await log(rows[0]!.id)
		return rows[0]
	})
})
