import { readAuthBody, requireAuthPost, requireProfileSession } from '#server/auth/http'
import { redmineLogin } from '#server/auth/sessions'
import { signIn } from '#server/auth/signIn'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const body = await readAuthBody<{ userId?: unknown; password?: unknown }>(event)
	const session = requireProfileSession(event, body?.userId)
	const password = body.password

	if (typeof password !== 'string' || !password || password.length > 4096) {
		throw createError({ statusCode: 400 })
	}

	const redmineId = session.user.id
	const login = redmineLogin(event.context.db, redmineId)

	try {
		await signIn(event, options, { login, password }, {
			mode: 'reauth', redmineId, session: session.binding, method: session.method
		})
	} catch (cause) {
		// 401 зарезервирован для истёкшей сессии обёртки.
		if (isError(cause) && cause.statusCode === 401) {
			throw createError({ statusCode: 422 })
		}

		throw cause
	}

	return sendNoContent(event)
})
