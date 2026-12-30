import { taskDestination } from '#shared/auth'
import { getAuthSession } from '../../../auth/http'
import { linkYandex, yandexAccount } from '../../../auth/sessions'
import { signIn } from '../../../auth/signIn'
import { yandexEnabled, yandexProfile } from '../../../auth/yandex'
import { clearFlow, saveFlow, takeAuthorization } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	setResponseHeader(event, 'Cache-Control', 'no-store')
	setResponseHeader(event, 'Referrer-Policy', 'no-referrer')

	const { state, code, error } = getQuery(event)
	let back = '/login'
	let issue = ''

	function fail(reason: string) {
		return sendRedirect(event, back + '?yandex=' + reason + issue, 303)
	}

	try {
		const flow = typeof state === 'string' && yandexEnabled() && takeAuthorization(event, state)

		if (!flow) {
			return fail('expired')
		}

		if (flow.mode === 'link') {
			back = flow.fromProfile ? '/profile/sign-in' : '/login/yandex/first-login'
		}

		if (flow.issue) {
			issue = '&issue=' + flow.issue
		}

		if (error || typeof code !== 'string' || !code) {
			return fail(error === 'access_denied' ? 'cancelled' : 'failed')
		}

		const { yandexId, login } = await yandexProfile(code, flow.verifier)
		const db = event.context.db
		const { options } = flow
		const destination = taskDestination(flow.issue)

		// За время запроса к Яндексу сессию могли отозвать в другой вкладке.
		const session = getAuthSession(event)

		if ((session?.binding ?? null) !== flow.session) {
			return fail('expired')
		}

		if (flow.mode === 'link') {
			if (!session) {
				return fail('expired')
			}

			if (session.needsPassword) {
				return fail('reauth')
			}

			linkYandex(db, session.user.id, yandexId)
			clearFlow(event, options)

			return sendRedirect(event, destination, 303)
		}

		const account = yandexAccount(db, yandexId)

		if (account?.credentials) {
			try {
				await signIn(event, options, account.credentials, {
					mode: 'auto', yandexId, redmineId: account.id, saved: account.saved, session: flow.session
				})

				return sendRedirect(event, destination, 303)
			} catch (cause) {
				if (!isError(cause) || ![401, 403].includes(cause.statusCode)) {
					throw cause
				}

				// После отказа не повторяем попытку со старым паролем.
				db.prepare(`
					UPDATE redmine_credentials SET status = 'reauth_required'
					WHERE user_id = (SELECT id FROM users WHERE yandex_id = ?) AND encrypted_data = ?
				`).run(yandexId, account.saved)
			}
		}

		saveFlow(event, options, {
			state: null, origin: flow.origin, session: flow.session, issue: flow.issue,
			yandexId, login, redmineId: account?.id ?? null
		})

		return sendRedirect(event, '/login/yandex/link-account', 303)
	} catch (cause) {
		if (isError(cause) && cause.statusCode === 410) {
			return fail('expired')
		}

		if (isError(cause) && cause.statusCode === 409) {
			return fail('conflict')
		}

		if (isError(cause) && cause.statusCode === 429) {
			return fail('limited')
		}

		return fail('failed')
	}
})
