import { createError, defineEventHandler, readValidatedBody } from 'h3'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { entrySchemas, kinds, relations, parentFields } from '../../../shared/site'
import { requireAccess } from '../../auth/access'
import { db } from '../../database'
import { entries, attachments, changes, files, notifications } from '../../database/site'
import { validSection, localSection } from '../../modules/templates'
import { handleMediaConflict } from '../../modules/media'

const key = z.object({ kind: z.enum(kinds), id: z.number().int().positive(), version: z.number().int().positive() })
const schema = z.discriminatedUnion('action', [
	key.extend({ action: z.literal('delete') }),
	key
		.partial({ id: true, version: true })
		.extend({
			action: z.literal('save'),
			data: z.record(z.unknown()),
			position: z.number().int().min(0).max(1000000),
			active: z.boolean(),
		}),
])
export default defineEventHandler(async (event) => {
	const input = await readValidatedBody(event, schema.parse)
	const { kind, id, version } = input
	const staff = await requireAccess(
		event,
		kind === 'pages' ? 'pages' : 'content',
		input.action === 'delete' ? 'delete' : 'write',
	)
	if (!!id !== !!version) throw createError({ statusCode: 400 })
	return db
		.transaction(async (tx) => {
			const relation = relations[kind]
			if (relation || Object.values(relations).some(r => r.parent === kind)) await tx.execute(sql`select pg_advisory_xact_lock(445412)`)
			const where = and(eq(entries.id, id ?? -1), eq(entries.kind, kind), eq(entries.version, version ?? -1))
			const [prior] = id ? await tx.select().from(entries).where(where).for('update') : []
			if (id && !prior) throw createError({ statusCode: 409 })
			if (kind === 'settings' && (input.action === 'delete' || !input.active)) throw createError({ statusCode: 400 })
			let recordId = id
			if (input.action === 'delete') {
				if (kind === 'pages' && prior?.key === '/') throw createError({ statusCode: 400 })
				for (const [childKind, rule] of Object.entries(relations)) {
					if (rule.parent !== kind) continue
					const children = await tx.select({ id: entries.id }).from(entries).where(and(
						eq(entries.kind, childKind),
						sql`${entries.data} ->> ${rule.field}::text = ${String(id)}`,
					)).limit(1)
					if (children.length) throw createError({ statusCode: 409 })
				}
				if (kind === 'forms') await tx.delete(notifications).where(eq(notifications.formId, id!))
				await tx.delete(entries).where(where)
			} else {
				if (relation && input.data[relation.field] != null) {
					const parentId = z.number().int().positive().safeParse(input.data[relation.field])
					if (!parentId.success) throw createError({ statusCode: 400 })
					const [parent] = await tx.select().from(entries).where(and(eq(entries.id, parentId.data), eq(entries.kind, relation.parent)))
					if (!parent) throw createError({ statusCode: 409 })
					Object.assign(input.data, parentFields(kind, parent.data))
				}
				const parsed = entrySchemas[kind].safeParse(input.data)
				if (!parsed.success)
					throw createError({ statusCode: 400, data: parsed.error.issues.map((i) => i.path.join('.')) })
				const data = parsed.data
				if (kind === 'forms' && 'slug' in data && data.slug === 'callback') throw createError({ statusCode: 409 })
				if ('sections' in data) data.sections = data.sections.map(s => ({ ...s, content: localSection(s).content }))
				if (
					'sections' in data
					&& (!data.sections.every(validSection) || (prior?.key === '/' && (data.path !== '/' || !input.active)))
				)
					throw createError({ statusCode: 400 })
				if (kind === 'documents' && 'href' in data && data.href.startsWith('/api/documents')) {
					const fileId = z.string().uuid().safeParse(data.href.split('=')[1])
					if (
						!fileId.success
						|| !(await tx.select({ id: files.id }).from(files).where(eq(files.id, fileId.data))).length
					)
						throw createError({ statusCode: 400 })
				}
				const values = {
					kind,
					data,
					active: input.active,
					position: input.position,
					key:
						'path' in data
							? data.path
							: 'slug' in data && typeof data.slug === 'string'
								? data.slug
								: 'locale' in data
									? data.locale + ':' + data.name
									: kind === 'settings'
										? 'site'
										: prior?.key ?? null,
				}
				const [saved] = prior
					? await tx
							.update(entries)
							.set({ ...values, version: sql`${entries.version}+1` })
							.where(where)
							.returning({ id: entries.id })
					: await tx.insert(entries).values(values).returning({ id: entries.id })
				recordId = saved!.id
				const ids = [
					...new Set([...JSON.stringify(data).matchAll(/"\/api\/media\/([\da-f-]{36})"/gi)].map((m) => m[1]!)),
				]
				const previous = await tx.delete(attachments).where(eq(attachments.entryId, recordId)).returning()
				if (ids.some((value) => !previous.some((p) => p.mediaId === value)) && !(await staff.canRead('media')))
					throw createError({ statusCode: 403 })
				if (ids.length) await tx.insert(attachments).values(ids.map((mediaId) => ({ mediaId, entryId: saved!.id })))
			}
			await tx
				.insert(changes)
				.values({ actor: staff.user.id, resource: kind, record: String(recordId), action: input.action })
			return { id: recordId }
		})
		.catch((error: unknown) => {
			if (error instanceof Error && (error.cause as { code?: string })?.code === '23505')
				throw createError({ statusCode: 409 })
			return handleMediaConflict(error)
		})
})
