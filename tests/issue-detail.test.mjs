import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRedmineClient } from '../server/redmine/client.ts'
import { issueDetails } from '../server/redmine/detail.ts'
import { testAccess } from './redmine-access.mjs'

function client(t, fields) {
	t.mock.method(globalThis, 'fetch', async url => {
		if (url.pathname === '/issues.json') {
			return Response.json({ issues: [], total_count: 0, offset: 0 })
		}

		return Response.json({ issue: { id: 7, subject: 'Test', ...fields } })
	})

	return createRedmineClient(testAccess(new URL('https://example.test/')))
}

test('empty Redmine collections produce an empty card history without authorizing comment writes', async t => {
	const rm = client(t, { journals: null, watchers: null, custom_fields: null, children: null, relations: null, attachments: null })
	const card = await issueDetails(rm, 7)

	for (const key of ['journals', 'watchers', 'customFields', 'children', 'related', 'attachments']) {
		assert.deepEqual(card[key], [])
	}

	await assert.rejects(rm.comments.add(7, 'Test'), { statusCode: 502 })
})

test('card uses its number when the subject is null', async t => {
	const rm = client(t, { subject: null })

	assert.equal((await issueDetails(rm, 7)).title, 'Задача #7')
	await assert.rejects(rm.issues.get(7), { statusCode: 502 })
})

test('card keeps valid comments and changes alongside null history fields', async t => {
	const rm = client(t, {
		journals: [
			null,
			{ id: null, notes: null },
			{ id: 2, notes: 'Hello', private_notes: null, details: null, user: null },
			{ id: 1, notes: null, details: [null, { name: null }, { name: 'subject', old_value: null, new_value: 'Test' }] }
		]
	})

	const card = await issueDetails(rm, 7)

	assert.equal(card.journals.length, 2)
	assert.equal(card.journals[0].notes, 'Hello')
	assert.deepEqual(card.journals[0].changes, [])
	assert.deepEqual(card.journals[1].changes, [{ label: 'Тема', from: '—', to: 'Test' }])
	await assert.rejects(rm.issues.get(7, 'journals'), { statusCode: 502 })
})

test('privacy changes display boolean, numeric and string flags and preserve unknown values', async t => {
	const details = [[false, true], [1, 0], ['0', '1'], ['true', 'false'], [null, 'unknown']].map(([old_value, new_value]) => ({
		property: 'attr', name: 'is_private', old_value, new_value
	}))

	const rm = client(t, { journals: [{ id: 1, details }] })
	const { journals } = await issueDetails(rm, 7)

	assert.deepEqual(journals[0].changes.map(({ from, to }) => [from, to]), [
		['Нет', 'Да'], ['Да', 'Нет'], ['Нет', 'Да'], ['Да', 'Нет'], ['—', 'unknown']
	])
})

test('partial custom fields preserve scalar values without inventing a missing field ID', async t => {
	const rm = client(t, { custom_fields: [{ value: [false, null, 0, 'abc'] }, { id: 2 }, { name: 'Visible', value: true }] })
	const card = await issueDetails(rm, 7)

	assert.deepEqual(card.customFields, [
		{ name: 'Поле', value: 'false, 0, abc' },
		{ name: 'Поле #2', value: '' },
		{ name: 'Visible', value: 'true' }
	])
})

test('null rows do not hide valid observers, fields, attachments or links', async t => {
	const rm = client(t, {
		watchers: [null, { name: null }, { name: 'Tester' }],
		custom_fields: [null, { id: 1, name: 'Platform', value: null }],
		attachments: [null, { id: 1, filename: null }, { id: 2, filename: 'test.txt', filesize: null }],
		children: [null, { id: null }, { id: 3, subject: null }],
		relations: [null, { issue_id: 7, issue_to_id: null }, { issue_id: 7, issue_to_id: 4, relation_type: null }]
	})

	const card = await issueDetails(rm, 7)

	assert.deepEqual(card.watchers, ['Tester'])
	assert.deepEqual(card.customFields, [{ name: 'Platform', value: '' }])
	assert.deepEqual(card.attachments, [{ id: 2, name: 'test.txt', size: null, date: null }])
	assert.deepEqual(card.children.map(item => item.title), ['Задача #3'])
	assert.deepEqual(card.related.map(item => item.id), [4])
})

test('history identifies decimal estimates independently of custom field labels', async t => {
	const rm = client(t, {
		custom_fields: [{ id: 4, name: 'Оценка', value: '5' }],
		journals: [{ id: 1, details: [
			{ property: 'attr', name: 'estimated_hours', old_value: '2.66667', new_value: '2.6833333333333336' },
			{ property: 'cf', name: '4', old_value: '3', new_value: '5' }
		] }]
	})

	const { journals } = await issueDetails(rm, 7)

	assert.deepEqual(journals[0].changes, [
		{ field: 'estimated_hours', label: 'Оценка', from: '2.66667', to: '2.6833333333333336' },
		{ label: 'Оценка', from: '3', to: '5' }
	])
})
