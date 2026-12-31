import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('status changes send only the selected ID in a single Redmine PUT', async t => {
	const requests = []
	const { url, status } = await startFixture(t, { onRequest: request => requests.push(request) })
	const path = url + '/api/issues/701/status'
	const options = url + '/api/issues/701/options'
	const headers = { origin: url, 'content-type': 'application/json' }
	const login = await fetch(url + '/api/auth/login', { method: 'POST', headers, body: JSON.stringify({ login: 'first', password: ' pass+& ' }) })
	const cookie = login.headers.get('set-cookie').split(';')[0]
	const input = { userId: 42, statusId: 2 }

	function change(fields = {}, overrides = {}) {
		return fetch(path, { method: 'POST', headers: { ...headers, cookie, ...overrides }, body: JSON.stringify({ ...input, ...fields }) })
	}

	assert.equal((await fetch(options)).status, 401)
	assert.equal((await change({}, { cookie: '' })).status, 401)
	assert.equal((await change({}, { origin: 'https://other.invalid' })).status, 403)
	assert.equal((await change({ userId: 43 })).status, 409)
	assert.equal((await change({ userId: '42' })).status, 409)
	assert.equal((await change({ statusId: null })).status, 400)
	assert.equal((await change({ statusId: '2' })).status, 400)

	const update = { as: 'first', method: 'PUT', path: '/rm/issues/701.json' }
	const beforeDenied = requests.length

	assert.equal((await change({ statusId: 99 })).status, 403)
	assert.deepEqual(requests.slice(beforeDenied), [update])

	const beforeOptions = requests.length
	const { statuses: menu, assignees } = await (await fetch(options, { headers: { cookie } })).json()

	assert.deepEqual(requests.slice(beforeOptions), [{ as: 'first', method: 'GET', path: '/rm/issues/701' }])
	assert.equal(assignees.currentId, 45)

	assert.equal(menu.currentId, 1)
	assert.deepEqual(menu.items.map(item => item.label), status.options)
	status.disabled = true

	const restricted = await (await fetch(options, { headers: { cookie } })).json()

	assert.deepEqual(restricted.statuses, { currentId: null, items: [] })
	assert.deepEqual(restricted.assignees, assignees)
	assert.equal((await change()).status, 403)
	status.disabled = false
	assert.equal(status.writes.length, 0)

	const before = requests.length
	const updated = await (await change({ subject: 'ignored' })).json()

	assert.deepEqual(requests.slice(before), [update])
	assert.deepEqual(updated, { ok: true })
	assert.deepEqual(status.writes, [{ issue: { status_id: 2 } }])

	status.reject = true

	const rejected = await change({ statusId: 3 })

	assert.equal(rejected.status, 422)
	assert.doesNotMatch(await rejected.text(), /hidden-field/)
	status.reject = false

	const beforeInterrupt = requests.length

	status.interrupt = true
	status.ignore = true
	assert.equal((await change({ statusId: 3 })).status, 502)
	status.ignore = false
	assert.equal((await change({ statusId: 3 })).status, 502)
	assert.equal(status.id, 3)
	assert.deepEqual(requests.slice(beforeInterrupt), [update, update])
	assert.equal(status.writes.length, 4)
})
