import { defineEventHandler, getValidatedQuery } from 'h3'
import { z } from 'zod'
import { activeEntries } from '../modules/site'
import type { Data } from '../../shared/site'

export default defineEventHandler(async event => {
	const { locale } = await getValidatedQuery(event, z.object({ locale: z.string().default('ru') }).parse)
	const rows = await activeEntries(['translations'])
	return Object.fromEntries(rows.map(row => row.data as Data<'translations'>).filter(r => r.locale === locale).map(r => [r.name, r.value]))
})
