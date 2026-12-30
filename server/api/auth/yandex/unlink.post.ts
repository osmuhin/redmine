import type { SQLOutputValue } from 'node:sqlite'
import { readAuthBody, requireAuthPost, requireRecentPassword, sessionCookie } from '#server/auth/http'
import { logoutRedmine } from '#server/auth/redmine'
import { readWebSession } from '#server/auth/sessions'
import { clearFlow } from '#server/auth/yandexFlow'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const body = await readAuthBody<{ userId?: unknown }>(event)
	const session = requireRecentPassword(event, body?.userId)
	const db = event.context.db
	let revoked: Record<string, SQLOutputValue>[]

	db.exec('BEGIN IMMEDIATE')

	try {
		db.prepare('UPDATE users SET yandex_id = NULL, yandex_prompted_at = unixepoch() WHERE redmine_user_id = ?').run(session.user.id)

		revoked = db.prepare(`
			DELETE FROM sessions WHERE method = 'yandex'
			AND user_id = (SELECT id FROM users WHERE redmine_user_id = ?)
			RETURNING token_hash, encrypted_cookies, key_version
		`).all(session.user.id)

		db.exec('COMMIT')
	} catch (error) {
		if (db.isTransaction) {
			db.exec('ROLLBACK')
		}

		throw error
	}

	clearFlow(event, options)

	const signedOut = session.method === 'yandex'

	if (signedOut) {
		deleteCookie(event, sessionCookie, options)
	}

	// Локальный отзыв уже зафиксирован. Ограничиваем число одновременных запросов к Redmine.
	const batchSize = 4

	for (let i = 0; i < revoked.length; i += batchSize) {
		await Promise.allSettled(revoked.slice(i, i + batchSize).map(async row => {
			const web = readWebSession(db, session.user.id, row)

			if (web) {
				await logoutRedmine(web.base, web.cookies)
			}
		}))
	}

	return { signedOut }
})
