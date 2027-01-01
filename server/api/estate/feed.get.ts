import { defineEventHandler, setResponseHeader, createError, getQuery } from 'h3'
import { offers } from '../../modules/estate'

import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { feedSettings } from '../../database/site'
import { feedFormats } from '../../../shared/site'
import { generateFeed, escapeXml as escape } from '../../modules/feeds'

export default defineEventHandler(async (event) => {
	const { format } = getQuery(event)
	if (format !== undefined && (typeof format !== 'string' || !Object.hasOwn(feedFormats, format))) throw createError({ statusCode: 400 })
	const rows = await offers({ type: 'all' })
	setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
	if (format) {
		const profiles = await db.select().from(feedSettings).where(eq(feedSettings.active, true)).orderBy(feedSettings.id)
		return generateFeed(format as keyof typeof feedFormats, profiles, rows)
	}
	return (
		'<?xml version="1.0" encoding="UTF-8"?><offers>'
		+ rows
			.map(
				(f) =>
					'<offer id="'
					+ escape(f.id)
					+ '">'
					+ Object.entries(f)
						.filter(([key, value]) => key !== 'id' && value != null)
						.map(([key, v]) => '<' + key + '>' + escape(Array.isArray(v) ? v.join(', ') : v) + '</' + key + '>')
						.join('')
						+ '</offer>',
			)
			.join('')
			+ '</offers>'
	)
})
