import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('assignment sends only the selected ID in a single Redmine PUT', async t => {
	const requests = []
	const { url, assignment } = await startFixture(t, { onRequest: request => requests.push(request) })
	const path = url + '/api/issues/701/assignee'
	const options = url + '/api/issues/701/options'
	const headers = { origin: url, 'content-type': 'application/json' }
	const login = await fetch(url + '/api/auth/login', { method: 'POST', headers, body: JSON.stringify({ login: 'first', password: ' pass+& ' }) })
	const cookie = login.headers.get('set-cookie').split(';')[0]

	function change(fields = {}, overrides = {}) {
		const body = JSON.stringify({ userId: 42, assigneeId: 42, ...fields })

		return fetch(path, { method: 'POST', headers: { ...headers, cookie, ...overrides }, body })
	}

	assert.equal((await fetch(options)).status, 401)

	const { assignees: menu } = await (await fetch(options, { headers: { cookie } })).json()

	assert.equal(menu.currentId, 45)
	assert.deepEqual(menu.items.map(item => item.label), ['User 42', 'User 43', 'User 44', 'User 45', 'User 46'])
	assert.equal((await change({}, { origin: 'https://other.invalid' })).status, 403)
	assert.equal((await change({ userId: 43 })).status, 409)
	assert.equal((await change({ userId: undefined })).status, 409)
	assert.equal((await change({ assigneeId: null })).status, 400)
	assert.equal((await change({ assigneeId: '42' })).status, 400)

	const update = { as: 'first', method: 'PUT', path: '/rm/issues/701.json' }
	const beforeDenied = requests.length

	assert.equal((await change({ assigneeId: 99 })).status, 403)
	assert.deepEqual(requests.slice(beforeDenied), [update])
	assignment.disabled = true
	assert.equal((await change()).status, 403)
	assignment.disabled = false
	assert.equal(assignment.writes.length, 0)

	const before = requests.length
	const result = await change({ subject: 'ignored' })

	assert.deepEqual(requests.slice(before), [update])
	assert.deepEqual(await result.json(), { ok: true })
	assert.deepEqual(assignment.writes, [{ issue: { assigned_to_id: 42 } }])
	assert.equal((await change({ assigneeId: 43 })).status, 200)
	assignment.id = null
	assert.equal((await change()).status, 200)

	const beforeInterrupt = requests.length

	assignment.interrupt = true
	assert.equal((await change({ assigneeId: 43 })).status, 502)
	assert.equal(assignment.writes.length, 4)
	assert.deepEqual(requests.slice(beforeInterrupt), [update])
})
