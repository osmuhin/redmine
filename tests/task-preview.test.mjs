import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localDay, taskPreview } from '../app/utils/taskPreview.ts'

const task = {
	id: 1842,
	title: 'Реальная задача с номером из макета',
	status: 'Согласование',
	updatedOn: '2026-01-03T22:15:00Z',
	dueDate: '2026-01-04'
}

test('deadlines stay on the supplied calendar day and expire only the next day', () => {
	const today = localDay(new Date(2026, 0, 4, 0, 1))

	assert.equal(today, '2026-01-04')

	const issue = taskPreview(task, today)

	assert.match(issue.due, /^4 янв/)
	assert.equal(issue.overdue, false)
	assert.equal(taskPreview(task, '2026-01-05').overdue, true)
	assert.equal(issue.status, 'Согласование')
	assert.equal(issue.to, '/tasks/1842')
})

test('missing issue dates do not produce invalid dates or a false overdue flag', () => {
	const issue = taskPreview({ ...task, dueDate: null, updatedOn: null }, '2026-01-10')

	assert.equal(issue.due, undefined)
	assert.equal(issue.overdue, false)
	assert.equal(issue.updated, '—')
})
