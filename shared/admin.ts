export const permissions = {
	users: ['read'],
	news: ['read', 'write', 'publish', 'delete'],
	media: ['read', 'upload', 'delete'],
	content: ['read', 'write', 'delete'],
	pages: ['read', 'write', 'delete'],
	estate: ['read', 'write', 'delete', 'import'],
	leads: ['read', 'write', 'delete'],
} as const

export interface AdminUser {
	id: string
	name: string
	email: string
	owner: boolean
	roles: string[]
	canReadUsers: boolean
	canReadNews: boolean
	grants: string[]
}
