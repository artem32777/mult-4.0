import { defineEventHandler, readValidatedBody, createError } from 'h3'
import { eq, sql, and, gt, lt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../database'
import { selections } from '../database/site'
import { offers } from '../modules/estate'

export default defineEventHandler(async event => {
	const { ids } = await readValidatedBody(event, z.object({ ids: z.array(z.string().regex(/^[\w-]{1,90}$/)).min(1).max(100) }).parse)
	const valid = (await offers({ ids, type: 'all' })).map(f => f.id).sort()
	if (!valid.length) throw createError({ statusCode: 400 })
	const expiry = sql`now() - interval '90 days'`
	const [existing] = await db.select({ id: selections.id }).from(selections).where(and(eq(selections.ids, valid), gt(selections.createdAt, sql`now()-interval '1 day'`))).limit(1)
	if (existing) return existing
	await db.delete(selections).where(lt(selections.createdAt, expiry))
	const [created] = await db.insert(selections).values({ ids: valid }).returning({ id: selections.id })
	return created!
})
