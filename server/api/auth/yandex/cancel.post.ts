import { requireAuthPost } from '../../../auth/http'
import { clearFlow, pendingConfirmation } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	const options = requireAuthPost(event)
	const body = await readBody<{ reference?: unknown }>(event, { strict: true })
	const pending = pendingConfirmation(event)

	if (pending && pending.reference === body?.reference) clearFlow(event, options)

	return sendNoContent(event)
})
