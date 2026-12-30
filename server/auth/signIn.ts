import type { H3Event } from 'h3'
import { loginRedmine, logoutRedmine, RedmineAuthError } from '#server/redmine/auth'
import { limitLogins, sessionCookie, type cookieOptions } from './http'
import { authConfig, createSession, readSession, sessionLifetime, type StoredCredentials, type SignInGrant } from './sessions'
import { clearFlow } from './yandexFlow'

export async function signIn(event: H3Event, options: ReturnType<typeof cookieOptions>, credentials: StoredCredentials, grant?: SignInGrant) {
	limitLogins(event, credentials.login)

	let config

	try {
		config = authConfig()
	} catch {
		throw createError({ statusCode: 503 })
	}

	const db = event.context.db

	const login = await loginRedmine(config.base, credentials).catch(error => {
		throw createError({ statusCode: error instanceof RedmineAuthError ? error.status : 502 })
	})

	const previous = getCookie(event, sessionCookie)
	const oldSession = readSession(db, previous)
	let session

	try {
		session = createSession(db, config, credentials, login, previous, grant)
	} catch (error) {
		await logoutRedmine(config.base, login.cookies).catch(() => {})
		throw error
	}

	setCookie(event, sessionCookie, session.token, { ...options, maxAge: sessionLifetime })
	clearFlow(event, options)

	if (oldSession) {
		await logoutRedmine(oldSession.base, oldSession.cookies).catch(() => {})
	}

	return { user: login.user, offerYandex: session.offerYandex }
}
