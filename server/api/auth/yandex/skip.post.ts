import { readAuthBody, requireAuthPost, requireProfileSession } from '../../../auth/http'
import { clearFlow } from '../../../auth/yandexFlow'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const body = await readAuthBody<{ userId?: unknown }>(event)
	const { user } = requireProfileSession(event, body?.userId)

	event.context.db.prepare('UPDATE users SET yandex_prompted_at = unixepoch() WHERE redmine_user_id = ?').run(user.id)
	clearFlow(event, options)

	return sendNoContent(event)
})
