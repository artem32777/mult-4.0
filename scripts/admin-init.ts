import { getAuth, siteSlug } from '../server/auth'
import { db, pool } from '../server/database'
import { z } from 'zod'

try {
	const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = z.object({
		ADMIN_EMAIL: z.string().email().transform(v => v.toLowerCase()),
		ADMIN_PASSWORD: z.string().min(12).max(128),
	}).parse(process.env)
	const api = getAuth().api
	const site = await db.query.organization.findFirst({ where: (org, { eq }) => eq(org.slug, siteSlug) })
	if (site) throw new Error('Admin already initialized')
	const existing = await db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, email) })
	if (existing && existing.role !== 'admin') throw new Error('Email already in use')
	const owner = existing ?? (await api.createUser({ body: { email, password, name: 'Администратор', role: 'admin' } })).user
	await api.createOrganization({ body: { name: 'Mult', slug: siteSlug, userId: owner.id } })
	console.log('Admin initialized')
} finally {
	await pool.end()
}
