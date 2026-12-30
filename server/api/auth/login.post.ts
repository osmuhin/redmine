import { limitLogins, readCredentials, requireAuthPost, sessionCookie } from '#server/auth/http'
import { loginRedmine, logoutRedmine, RedmineAuthError } from '#server/auth/redmine'
import { authConfig, createSession, readSession, sessionLifetime } from '#server/auth/sessions'

/**
 * Проверяет запрос и лимиты входа, авторизует пользователя в Redmine и выдаёт сессионную cookie обёртки.
 * После сохранения новой сессии пытается закрыть прежнюю веб-сессию. Браузеру возвращает только профиль.
 */
export default defineEventHandler(async event => {
	const options = requireAuthPost(event)
	const credentials = await readCredentials(event)

	limitLogins(event, credentials.login)

	let config

	try {
		config = authConfig()
	} catch {
		throw createError({ statusCode: 503 })
	}

	const login = await loginRedmine(config.base, credentials).catch(error => {
		throw createError({ statusCode: error instanceof RedmineAuthError ? error.status : 502 })
	})

	const previous = getCookie(event, sessionCookie)
	const oldSession = readSession(event.context.db, previous)
	const token = createSession(event.context.db, config, credentials, login, previous)

	setCookie(event, sessionCookie, token, { ...options, maxAge: sessionLifetime })

	if (oldSession) {
		await logoutRedmine(oldSession.base, oldSession.cookies).catch(() => {})
	}

	return { user: login.user }
})
