import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('history preferences persist per account and reject stale writes', async t => {
	const { url } = await startFixture(t)

	function post(path, body, cookie = '') {
		return fetch(url + path, {
			method: 'POST',
			headers: { origin: url, 'content-type': 'application/json', cookie },
			body: JSON.stringify(body)
		})
	}

	async function login(name) {
		const response = await post('/api/auth/login', { login: name, password: ' pass+& ' })

		assert.equal(response.status, 200)

		return response.headers.get('set-cookie').split(';')[0]
	}

	async function read(cookie) {
		const response = await fetch(url + '/api/auth/session', { headers: { cookie } })

		return (await response.json()).history
	}

	const first = await login('test')
	const other = await login('another')
	const path = '/api/settings/history'
	const body = { userId: 42, hideChanges: true, sortOrder: 'oldest', revision: 0 }
	const saved = { hideChanges: true, sortOrder: 'oldest', revision: 1 }

	assert.equal(await read(first), undefined)
	assert.equal((await post(path, body)).status, 401)
	assert.equal((await post(path, body, other)).status, 409)

	for (const invalid of [{ hideChanges: 1 }, { sortOrder: 'invalid' }, { revision: -1 }, { extra: true }]) {
		assert.equal((await post(path, { ...body, ...invalid }, first)).status, 400)
	}

	assert.deepEqual(await (await post(path, body, first)).json(), saved)
	assert.deepEqual(await read(await login('test')), saved)
	assert.equal(await read(other), undefined)

	const stale = await post(path, { ...body, hideChanges: false }, first)

	assert.equal(stale.status, 409)
	assert.deepEqual((await stale.json()).data, saved)
	assert.deepEqual(await read(first), saved)
	assert.equal((await post(path, { ...body, revision: 1, hideChanges: false, sortOrder: 'newest' }, first)).status, 200)
	assert.deepEqual(await read(first), { hideChanges: false, sortOrder: 'newest', revision: 2 })
})
