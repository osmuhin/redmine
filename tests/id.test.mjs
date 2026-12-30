import assert from 'node:assert/strict'
import { test } from 'node:test'
import { issueNumber, taskDestination } from '../shared/auth.ts'
import { isPositiveId, parsePositiveId } from '../shared/utils/id.ts'

test('a route ID becomes a safe number and keeps its decimal form across login', () => {
	for (const [value, expected] of [['1', 1], ['1842', 1842], ['9007199254740991', Number.MAX_SAFE_INTEGER]]) {
		assert.equal(parsePositiveId(value), expected)
		assert.equal(issueNumber(value), value)
		assert.equal(taskDestination(value), '/tasks/' + value)
	}
})

test('invalid route and query IDs fall back to the task list', () => {
	for (const value of [undefined, null, 42, ['42'], '', '0', '-1', '+1', '01', ' 1', '1\n', '1.0', '1e2', '0x10', '9007199254740992', '../login']) {
		assert.equal(parsePositiveId(value), undefined)
		assert.equal(issueNumber(value), undefined)
		assert.equal(taskDestination(value), '/tasks')
	}
})

test('numeric Redmine IDs must already be positive safe integers', () => {
	assert.equal(isPositiveId(42), true)
	assert.equal(isPositiveId(Number.MAX_SAFE_INTEGER), true)

	for (const value of ['42', 0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
		assert.equal(isPositiveId(value), false)
	}
})
