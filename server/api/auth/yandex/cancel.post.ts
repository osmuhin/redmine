import { readAuthBody, requireAuthPost } from '#server/auth/http'
import { clearFlow, pendingConfirmation } from '#server/auth/yandexFlow'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const body = await readAuthBody<{ reference?: unknown }>(event)
	const pending = pendingConfirmation(event)

	if (pending && pending.reference === body?.reference) {
		clearFlow(event, options)
	}

	return sendNoContent(event)
})
