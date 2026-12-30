import { sessionCookie } from '#server/auth/http'
import { readSession } from '#server/auth/sessions'

export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const session = readSession(event.context.db, getCookie(event, sessionCookie))

	return { user: session?.user ?? null }
})
