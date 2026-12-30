import { requireAuthPost, sessionCookie } from '#server/auth/http'
import { logoutRedmine } from '#server/auth/redmine'
import { readSession, revokeSession } from '#server/auth/sessions'
import { clearFlow } from '#server/auth/yandexFlow'

/**
 * Отзывает локальную сессию и удаляет cookie браузера до обращения к Redmine.
 * Завершает запрос с кодом 204, даже если закрыть веб-сессию Redmine не удалось.
 */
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
