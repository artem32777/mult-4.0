import { createError, defineEventHandler, getRequestURL, toWebRequest } from 'h3'
import { getAuth } from '../../auth'

// Only session entry points are public. Admin and organization methods run server-side.
export default defineEventHandler((event) => {
	const path = getRequestURL(event).pathname
	if (event.method !== 'POST' || !['/api/auth/sign-in/email', '/api/auth/sign-out'].includes(path))
		throw createError({ statusCode: 404 })
	return getAuth().handler(toWebRequest(event))
})
