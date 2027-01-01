import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin, organization } from 'better-auth/plugins'
import { createAccessControl } from 'better-auth/plugins/access'
import { defaultStatements } from 'better-auth/plugins/organization/access'
import { permissions } from '../../shared/admin'
import { db } from '../database'
import * as schema from '../database/schema'

const statements = { ...defaultStatements, ...permissions }
const ac = createAccessControl(statements)
const roles: Record<string, ReturnType<typeof ac.newRole>> = {
	owner: ac.newRole(statements),
	member: ac.newRole({}),
}
export const siteSlug = 'mult'

export function authOrigins() {
	const origin = new URL(process.env.BETTER_AUTH_URL!).origin
	// Nuxt falls back to port 3000 when a second dev server starts.
	return import.meta.dev && origin === 'http://127.0.0.1:3157'
		? [origin, 'http://127.0.0.1:3000']
		: [origin]
}

function createAuth() {
	if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_URL || !process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32)
		throw new Error('Configure DATABASE_URL, BETTER_AUTH_URL and BETTER_AUTH_SECRET (min 32 characters)')

	return betterAuth({
		baseURL: process.env.BETTER_AUTH_URL,
		trustedOrigins: authOrigins(),
		secret: process.env.BETTER_AUTH_SECRET,
		database: drizzleAdapter(db, { provider: 'pg', schema }),
		emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
		plugins: [
			admin(),
			organization({
				ac,
				roles,
				dynamicAccessControl: { enabled: true },
			}),
		],
	})
}

let instance: ReturnType<typeof createAuth> | undefined
export function getAuth() {
	return instance ??= createAuth()
}
