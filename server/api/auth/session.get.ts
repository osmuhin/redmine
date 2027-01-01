import { readHistorySettings } from '#server/database/history'
import { getAuthSession } from '#server/auth/http'
import { yandexEnabled } from '#server/auth/yandex'

/** Возвращает профиль из локальной сессии или `user: null` для гостя. Повторный вход в Redmine не выполняется. */
export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const session = getAuthSession(event)

	return {
		user: session?.user ?? null,
		history: session ? readHistorySettings(event.context.db, session.user.id) : undefined,
		yandex: session && (session.linked || yandexEnabled()) ? { linked: session.linked, needsPassword: session.needsPassword } : undefined
	}
})
