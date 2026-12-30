import { randomBytes } from 'node:crypto'
import { issueNumber } from '#shared/auth'
import { limitLogins, readAuthBody, requireAuthPost, requireProfileSession } from '../../../auth/http'
import { startAuthorization } from '../../../auth/yandex'
import { saveFlow, sessionBinding } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	requireAuthPost(event)
	limitLogins(event)

	const body = await readAuthBody<{ mode?: unknown; issue?: unknown; userId?: unknown }>(event)
	const mode = body?.mode

	if (mode !== 'login' && mode !== 'link') throw createError({ statusCode: 400 })
	if (mode === 'link' && requireProfileSession(event, body.userId).linked) throw createError({ statusCode: 409 })

	const origin = new URL(getRequestHeader(event, 'origin')!)
	const state = randomBytes(32).toString('base64url')
	const { url, verifier } = startAuthorization(origin, state)

	saveFlow(event, { mode, verifier, origin: origin.origin, issue: issueNumber(body.issue), session: sessionBinding(event) }, state)

	return { url }
})
