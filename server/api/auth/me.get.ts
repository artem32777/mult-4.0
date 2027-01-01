import { defineEventHandler } from 'h3'

import { requireStaff } from '../../auth/access'
import type { AdminUser } from '../../../shared/admin'
import { permissions } from '../../../shared/admin'

export default defineEventHandler(async (event): Promise<AdminUser> => {
	const { user, roles, owner, canRead } = await requireStaff(event)
	const grants: string[] = []
	await Promise.all((Object.keys(permissions) as (keyof typeof permissions)[]).map(async resource=>{
		if (!owner && !await canRead(resource)) return
		for (const action of permissions[resource]) {
			if (owner || action==='read' || await canRead(resource, action)) grants.push(resource + '.' + action)
		}
	}))
	return { id: user.id, name: user.name, email: user.email, roles, owner, grants,
		canReadUsers: grants.includes('users.read'), canReadNews: grants.includes('news.read') }
})
