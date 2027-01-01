import { readAuthBody, requireAuthPost, requireProfileSession } from '#server/auth/http'
import { readHistorySettings } from '#server/database/history'
import type { HistorySettings } from '#shared/types/history'

export default defineEventHandler(async event => {
	requireAuthPost(event)

	const body = await readAuthBody<HistorySettings & { userId: number }>(event)
	const { user } = requireProfileSession(event, body?.userId)
	const { hideChanges, sortOrder, revision } = body

	if (typeof hideChanges !== 'boolean' || !['newest', 'oldest'].includes(sortOrder)
		|| !Number.isSafeInteger(revision) || revision < 0
		|| Object.keys(body).some(key => !['userId', 'hideChanges', 'sortOrder', 'revision'].includes(key))) {
		throw createError({ statusCode: 400 })
	}

	const db = event.context.db

	const value = JSON.stringify({
		hideChanges: hideChanges || undefined,
		sortOrder: sortOrder === 'oldest' ? sortOrder : undefined
	})

	const result = revision === 0
		? db.prepare(`
			INSERT INTO user_settings (user_id, section, value)
			VALUES ((SELECT id FROM users WHERE redmine_user_id = ?), 'history', ?)
			ON CONFLICT (user_id, section) DO NOTHING
		`).run(user.id, value)
		: db.prepare(`
			UPDATE user_settings SET value = ?, revision = revision + 1
			WHERE user_id = (SELECT id FROM users WHERE redmine_user_id = ?) AND section = 'history' AND revision = ?
		`).run(value, user.id, revision)

	if (!result.changes) {
		throw createError({ statusCode: 409, data: readHistorySettings(db, user.id) })
	}

	return { hideChanges, sortOrder, revision: revision + 1 }
})
