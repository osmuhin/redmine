import { requireAuthPost, sessionCookie } from '../../auth/http'
import { logoutRedmine } from '../../auth/redmine'
import { readSession, revokeSession } from '../../auth/sessions'
import { clearFlow } from '../../auth/yandexFlow'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const token = getCookie(event, sessionCookie)
	const session = readSession(event.context.db, token)

	if (token) {
		revokeSession(event.context.db, token)
	}

	deleteCookie(event, sessionCookie, options)
	clearFlow(event, options)

	// Локальная сессия уже отозвана, даже если Redmine не отвечает.
	if (session) {
		await logoutRedmine(session.base, session.cookies).catch(() => {})
	}

	return sendNoContent(event)
})
