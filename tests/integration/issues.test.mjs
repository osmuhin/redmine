import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('My issues in the built Nuxt app', { timeout: 30000 }, async t => {
	const { url, requests, sessions } = await startFixture(t)

	/** Авторизует тестового пользователя через Nuxt и возвращает cookie для запросов задач и времени. */
	async function signIn(login) {
		const response = await fetch(url + '/api/auth/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', origin: url },
			body: JSON.stringify({ login, password: ' pass+& ' })
		})

		assert.equal(response.status, 200)

		return response.headers.get('set-cookie').split(';')[0]
	}

	/** Запрашивает свои задачи с посторонними параметрами, чтобы проверить выбор фильтров на сервере. */
	function mine(cookie = '') {
		return fetch(url + '/api/issues?scope=mine&assigned_to_id=9&status_id=closed&key=ignored', { headers: { cookie } })
	}

	await t.test('guests and invalid sessions never contact Redmine', async () => {
		assert.equal((await mine()).status, 401)
		assert.equal((await mine('redmine_wrapper=bad')).status, 401)
		assert.equal(requests.length, 0)
	})

	await t.test('uses the owner’s key, server filters and all pages, grouping only Второстепенная', async () => {
		const first = await signIn('first')
		const other = await signIn('another')
		const response = await mine(first)

		assert.equal(response.status, 200)
		assert.match(response.headers.get('cache-control'), /no-store/)

		const result = await response.json()

		assert.deepEqual(result.primary.map(issue => issue.id), [197132, 123])
		assert.deepEqual(result.secondary.map(issue => issue.id), [1842])
		assert.equal(result.secondary[0].status, 'На согласовании')
		assert.equal(result.secondary[0].dueDate, null)
		assert.equal(result.primary[0].status, 'К выкладке')
		assert.equal(result.primary[0].title, 'Primary test issue')
		assert.equal(result.primary[0].type, 'Ошибка')
		assert.equal(result.primary[0].author, 'Author')
		assert.equal(result.primary[0].project, 'Test')
		assert.equal(result.primary[0].updatedOn, '2026-12-01T22:15:00Z')
		assert.equal(result.primary[0].dueDate, '2026-12-29')
		assert.doesNotMatch(JSON.stringify(result), /private description|fixture-|_redmine_session/)
		assert.deepEqual(requests.map(r => r.params.offset), ['0', '2'])

		for (const { as, params, cookie } of requests) {
			assert.equal(as, 'first')
			assert.equal(cookie, false)
			assert.equal(params.assigned_to_id, 'me')
			assert.equal(params.status_id, 'open')
			assert.equal(params.key, undefined)
		}

		assert.equal((await mine(other)).status, 200)
		assert.equal(requests.at(-1).as, 'another')
	})

	await t.test('rotated cookies work across pages, separate requests and logout without a personal API key', async () => {
		const cookie = await signIn('webonly')

		const responses = await Promise.all([mine(cookie), mine(cookie)])

		for (const response of responses) {
			assert.equal(response.status, 200)
			assert.equal((await response.json()).primary.length, 2)
		}

		assert.equal((await mine(cookie)).status, 200)
		assert.equal(requests.at(-1).as, 'webonly')
		assert.equal(requests.at(-1).cookie, true)
		assert.ok([...sessions.values()].includes('webonly'))

		const logout = await fetch(url + '/api/auth/logout', {
			method: 'POST', headers: { cookie, origin: url, 'Content-Type': 'application/json' }, body: '{}'
		})

		assert.equal(logout.status, 204)
		assert.ok(![...sessions.values()].includes('webonly'))
	})

	await t.test('distinguishes empty lists from denied access and upstream failures', async () => {
		const empty = await mine(await signIn('empty'))

		assert.equal(empty.status, 200)
		assert.deepEqual(await empty.json(), { primary: [], secondary: [] })

		for (const [login, status] of [['revoked', 401], ['denied', 403], ['broken', 502], ['redirected', 502], ['stuck', 502], ['invalid-preview', 502]]) {
			const res = await mine(await signIn(login))

			assert.equal(res.status, status, login)
			assert.doesNotMatch(await res.text(), /fixture-|private upstream error|_redmine_session/)
		}
	})

	await t.test('returns only total minutes for the current user and requested day', async () => {
		const cookie = await signIn('hours')

		/** Передаёт чужой ID в запросе времени и позволяет проверить, что сервер учитывает владельца сессии. */
		const time = (date, token) => fetch(url + '/api/time-entries?date=' + date + '&user_id=43', { headers: { cookie: token } })

		assert.equal((await time('2026-12-28', '')).status, 401)
		assert.equal((await time('2026-02-29', cookie)).status, 400)

		const response = await time('2026-12-28', cookie)

		assert.equal(response.status, 200)
		assert.match(response.headers.get('cache-control'), /no-store/)
		assert.deepEqual(await response.json(), { minutes: 95 })
		assert.equal(requests.at(-1).params.user_id, '42')
		assert.equal(requests.at(-1).params.spent_on, '2026-12-28')
		assert.equal(requests.at(-1).params.offset, '2')
		assert.equal((await time('2026-12-28', await signIn('nohours'))).status, 403)
	})
})
