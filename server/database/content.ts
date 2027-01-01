import { boolean, customType, index, integer, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const binary = customType<{ data: Buffer }>({ dataType: () => 'bytea' })
export const media = pgTable('media', {
	id: uuid().primaryKey().defaultRandom(),
	name: text().notNull(),
	width: integer().notNull(),
	height: integer().notNull(),
	size: integer().notNull(),
	data: binary().notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const news = pgTable('news', {
	id: serial().primaryKey(),
	slug: text().unique(),
	expireAt: timestamp('expire_at', { withTimezone: true }),
	category: text({ enum: ['Новости', 'Акции'] }).notNull(),
	title: text().notNull(),
	body: text().notNull(),
	imageId: uuid('image_id').references(() => media.id, { onDelete: 'restrict' }),
	published: boolean().default(false).notNull(),
	publishAt: timestamp('publish_at', { withTimezone: true }).notNull(),
	version: integer().notNull().default(1),
}, t => [index('news_feed').on(t.published, t.publishAt), index('news_cover').on(t.imageId)])
