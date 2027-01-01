import type { DatabaseSync } from 'node:sqlite'
import type { HistorySettings } from '#shared/types/history'

export function readHistorySettings(db: DatabaseSync, redmineId: number): HistorySettings | undefined {
	const row = db.prepare(`
		SELECT value, revision FROM user_settings JOIN users ON users.id = user_id
		WHERE redmine_user_id = ? AND section = 'history'
	`).get(redmineId)

	if (!row) {
		return
	}

	const value = JSON.parse(String(row.value))

	return {
		hideChanges: value.hideChanges === true,
		sortOrder: value.sortOrder === 'oldest' ? 'oldest' : 'newest',
		revision: Number(row.revision)
	}
}
