import { sessionCookie } from '#server/auth/http'
import { readSession } from '#server/auth/sessions'

/** Возвращает профиль из локальной сессии или `user: null` для гостя. Повторный вход в Redmine не выполняется. */
export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const session = readSession(event.context.db, getCookie(event, sessionCookie))

	return { user: session?.user ?? null }
})
