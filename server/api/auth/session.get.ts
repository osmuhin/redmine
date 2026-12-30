import { sessionCookie } from '../../auth/http'
import { readSession } from '../../auth/sessions'
import { yandexEnabled } from '../../auth/yandex'

export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const session = readSession(event.context.db, getCookie(event, sessionCookie))

	return {
		user: session?.user ?? null,
		yandex: session && (session.linked || yandexEnabled()) ? { linked: session.linked } : undefined
	}
})
