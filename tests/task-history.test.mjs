import assert from 'node:assert/strict'
import { test } from 'node:test'
import { taskHistory } from '../app/utils/taskHistory.ts'

const issue = {
	author: 'Автор',
	createdOn: '2026-12-29T10:35:00Z',
	journals: [
		{ id: 2, notes: '', changes: [{ label: 'Назначена' }] },
		{ id: 1, notes: '', changes: [{ label: 'Тема' }] }
	]
}

test('creation belongs to task parameters, even when the history is empty', () => {
	assert.deepEqual(taskHistory(issue, true).map(entry => entry.hidden), [true, true])
	assert.deepEqual(taskHistory(issue, false).map(entry => entry.id), [2, 1])
})

test('hiding changes preserves standalone comments and comments with edits', () => {
	const journals = [
		{ id: 3, notes: 'Комментарий', changes: [] },
		{ ...issue.journals[0], notes: 'Передаю задачу', private: true },
		issue.journals[1]
	]

	const entries = taskHistory({ ...issue, journals }, true).filter(entry => !entry.hidden)

	assert.deepEqual(entries.map(entry => entry.message), ['Комментарий', 'Передаю задачу'])
	assert.equal(entries[1].private, true)
})
