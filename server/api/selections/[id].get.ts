import { defineEventHandler, getValidatedRouterParams, createError } from 'h3'
import { and, eq, gt, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../database'
import { selections } from '../../database/site'

export default defineEventHandler(async event => {
	const { id } = await getValidatedRouterParams(event, z.object({ id: z.string().uuid() }).parse)
	const [item] = await db.select({ ids: selections.ids }).from(selections).where(and(eq(selections.id, id), gt(selections.createdAt, sql`now()-interval '90 days'`)))
	if (!item) throw createError({ statusCode: 404 })
	return item
})
