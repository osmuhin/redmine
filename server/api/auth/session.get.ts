import { getAuthSession } from '../../auth/http'
import { yandexEnabled } from '../../auth/yandex'

export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const session = getAuthSession(event)

	return {
		user: session?.user ?? null,
		yandex: session && (session.linked || yandexEnabled()) ? { linked: session.linked, needsPassword: session.needsPassword } : undefined
	}
})
