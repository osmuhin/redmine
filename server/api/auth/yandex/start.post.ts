import { issueNumber } from '#shared/auth'
import { getAuthSession, limitLogins, readAuthBody, requireAuthPost, requireRecentPassword } from '../../../auth/http'
import { startAuthorization } from '../../../auth/yandex'
import { saveFlow } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	const { origin: appUrl, options } = requireAuthPost(event)

	limitLogins(event)

	const body = await readAuthBody<{ mode?: unknown; issue?: unknown; userId?: unknown; source?: unknown }>(event)
	const mode = body?.mode

	if (mode !== 'login' && mode !== 'link') {
		throw createError({ statusCode: 400 })
	}

	const session = mode === 'link' ? requireRecentPassword(event, body.userId) : getAuthSession(event)

	if (mode === 'link' && session?.linked) {
		throw createError({ statusCode: 409 })
	}

	const { url, state, verifier } = startAuthorization(appUrl)

	saveFlow(event, options, {
		mode, state, verifier, fromProfile: mode === 'link' && body.source === 'profile',
		origin: appUrl.origin, issue: issueNumber(body.issue), session: session?.binding ?? null
	})

	return { url }
})
