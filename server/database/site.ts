import {
	boolean,
	customType,
	doublePrecision,
	index,
	integer,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core'
import { media } from './content'

const stamp = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
export const entries = pgTable(
	'site_entries',
	{
		id: serial().primaryKey(),
		kind: text().notNull(),
		key: text(),
		data: jsonb().$type<Record<string, unknown>>().notNull(),
		active: boolean().default(true).notNull(),
		position: integer().notNull().default(100),
		version: integer().default(1).notNull(),
	},
	(t) => [uniqueIndex('entry_key').on(t.kind, t.key), index('entry_order').on(t.kind, t.active, t.position)],
)

export const files = pgTable('documents', {
	id: uuid().defaultRandom().primaryKey(),
	name: text().notNull(),
	data: customType<{ data: Buffer }>({ dataType: () => 'bytea' })().notNull(),
	createdAt: stamp(),
})
export const attachments = pgTable(
	'entry_media',
	{
		entryId: integer('entry_id')
			.notNull()
			.references(() => entries.id, { onDelete: 'cascade' }),
		mediaId: uuid('media_id')
			.notNull()
			.references(() => media.id, { onDelete: 'restrict' }),
	},
	(t) => [uniqueIndex('entry_attachment').on(t.mediaId, t.entryId)],
)

export const notifications = pgTable('form_notifications', {
	formId: integer('form_id').primaryKey(),
	subject: text().notNull(),
	recipients: text().array().notNull(),
	active: boolean().notNull(),
	version: integer().notNull().default(1),
})
export const leads = pgTable(
	'leads',
	{
		form: text().default('callback').notNull(),
		mailDelivery: text('mail_delivery', { enum: ['pending', 'disabled', 'accepted', 'failed', 'unknown'] }).default('disabled').notNull(),
		delivery: text({ enum: ['pending', 'disabled', 'no_phone', 'accepted', 'failed', 'unknown'] }).default('disabled').notNull(),
		remoteId: text('remote_id'),
		httpStatus: integer('http_status'),
		source: text().default('').notNull(),
		details: jsonb().$type<Record<string, string>>().default({}).notNull(),
		id: serial().primaryKey(),
		name: text().notNull(),
		phone: text().notNull(),
		status: text({ enum: ['new', 'work', 'done'] })
			.default('new')
			.notNull(),
		note: text().notNull().default(''),
		createdAt: stamp(),
		version: integer().default(1).notNull(),
	},
	(t) => [index('lead_date').on(t.createdAt)],
)

const directoryFields = () => ({
	id: integer().primaryKey(),
	title: text().notNull(),
	active: boolean().notNull().default(true),
	externalId: text('external_id').notNull().default(''),
	version: integer().default(1).notNull(),
})
const rangeFields = () => ({
	slug: text().notNull().default(''),
	floorMin: integer('floor_min').notNull().default(0),
	floorMax: integer('floor_max').notNull().default(0),
})
export const complexes = pgTable('estate_complexes', {
	...directoryFields(),
	...rangeFields(),
	address: text().notNull().default(''),
}, t => [uniqueIndex('complex_title').on(t.title)])
export const completions = pgTable('estate_completions', {
	...directoryFields(),
	eventDate: text('event_date').notNull(),
})
export const buildings = pgTable('buildings', {
	id: integer().primaryKey(),
	title: text().notNull(),
	complex: text().notNull(),
	completionId: integer('completion_id').references(() => completions.id),
	active: boolean().notNull().default(true),
	version: integer().default(1).notNull(),
})
export const feedSettings = pgTable('estate_feed_settings', {
	...directoryFields(),
	buildingId: integer('building_id').notNull().unique().references(() => buildings.id),
	city: text().notNull(),
	address: text().notNull(),
	latitude: doublePrecision().notNull(),
	longitude: doublePrecision().notNull(),
	developer: text().notNull(),
	salesPhone: text('sales_phone').notNull(),
	siteUrl: text('site_url').notNull(),
	storeys: integer().notNull(),
	readyQuarter: integer('ready_quarter').notNull(),
	readyYear: integer('ready_year').notNull(),
	complete: boolean().notNull(),
	cianProject: text('cian_project').notNull(),
	cianHouse: text('cian_house').notNull(),
	cianDeveloper: text('cian_developer').notNull(),
	yandexProject: text('yandex_project').notNull(),
	yandexHouse: text('yandex_house').notNull(),
	domclickProject: text('domclick_project').notNull(),
	domclickHouse: text('domclick_house').notNull(),
	domclickDeveloper: text('domclick_developer').notNull(),
})
export const estateSections = pgTable('estate_sections', {
	...directoryFields(),
	...rangeFields(),
	buildingId: integer('building_id').notNull().references(() => buildings.id),
}, t => [uniqueIndex('section_title').on(t.buildingId, t.title)])
export const floors = pgTable('estate_floors', {
	...directoryFields(),
	buildingId: integer('building_id').notNull().references(() => buildings.id),
	number: integer().notNull(),
}, t => [uniqueIndex('floor_number').on(t.buildingId, t.number)])
export const unitGroups = pgTable('estate_type_groups', {
	...directoryFields(),
	type: text().notNull(),
	slug: text().notNull(),
	living: boolean().notNull(),
})
export const unitTypes = pgTable('estate_types', {
	...directoryFields(),
	typeGroupId: integer('type_group_id').notNull().references(() => unitGroups.id),
	slug: text().notNull(),
	shortTitle: text('short_title').notNull(),
	rooms: integer().notNull(),
})
export const unitStatuses = pgTable('estate_statuses', {
	...directoryFields(),
	status: text().notNull(),
	hidePrice: boolean('hide_price').notNull(),
	additionalText: text('additional_text').notNull(),
	color: text().notNull(),
})
export const unitFeatures = pgTable('estate_features', {
	...directoryFields(),
}, t => [uniqueIndex('estate_feature_title').on(t.title)])
export const flats = pgTable(
	'flats',
	{
		id: text().primaryKey(),
		type: text().default('flat').notNull(),
		unitTypeId: integer('unit_type_id').references(() => unitTypes.id),
		unitStatusId: integer('unit_status_id').references(() => unitStatuses.id),
		number: text().default('').notNull(),
		externalId: text('external_id'),
		buildingId: integer('building_id')
			.notNull()
			.references(() => buildings.id),
		section: text().notNull().default(''),
		floor: integer().notNull(),
		rooms: integer().notNull(),
		title: text().notNull(),
		image: text().notNull(),
		cover: uuid().references(() => media.id, { onDelete: 'restrict' }),
		area: doublePrecision().notNull(),
		livingArea: doublePrecision('living_area').default(0).notNull(),
		kitchenArea: doublePrecision('kitchen_area').default(0).notNull(),
		planoplan: text().default('').notNull(),
		compassAngle: doublePrecision('compass_angle').default(0).notNull(),
		price: doublePrecision().notNull(),
		features: text().array().notNull(),
		status: text({ enum: ['available', 'reserved', 'sold', 'hidden'] }).notNull(),
		version: integer().default(1).notNull(),
	},
	(t) => [index('flat_selector').on(t.status, t.buildingId, t.rooms, t.floor), index('flat_price').on(t.price)],
)
export const estateRuns = pgTable('estate_import_runs', {
	id: serial().primaryKey(),
	actor: text().notNull(),
	source: text().notNull(),
	fingerprint: text(),
	total: integer().notNull(),
	created: integer().notNull().default(0),
	updated: integer().notNull().default(0),
	error: text(),
	createdAt: stamp(),
}, t => [index('estate_run_date').on(t.createdAt)])
export const changes = pgTable('admin_changes', {
	id: serial().primaryKey(),
	actor: text().notNull(),
	resource: text().notNull(),
	record: text().notNull(),
	action: text().notNull(),
	createdAt: stamp(),
})

export const sourceRows = pgTable(
	'legacy_content',
	{
		kind: text().notNull(),
		sourceId: text('source_id').notNull(),
		data: jsonb().$type<Record<string, string>>().notNull(),
	},
	(t) => [uniqueIndex('legacy_row').on(t.kind, t.sourceId)],
)

export const selections = pgTable(
	'selections',
	{
		id: uuid().defaultRandom().primaryKey(),
		ids: text().array().notNull(),
		createdAt: stamp(),
	},
	(t) => [index('selection_age').on(t.createdAt)],
)
