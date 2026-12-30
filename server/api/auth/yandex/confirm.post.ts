import { taskDestination } from '#shared/auth'
import { readCredentials, requireAuthPost } from '../../../auth/http'
import { signIn } from '../../../auth/signIn'
import { pendingConfirmation } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const { credentials, reference } = await readCredentials(event)
	const pending = pendingConfirmation(event)

	// Другая вкладка могла начать вход с другим Яндекс ID.
	if (!pending || pending.reference !== reference) {
		throw createError({ statusCode: 410 })
	}

	const { yandexId, redmineId, pendingHash, session } = pending

	await signIn(event, options, credentials, { mode: 'confirm', yandexId, redmineId, pendingHash, session })

	return { destination: taskDestination(pending.issue) }
})
