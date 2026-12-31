import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

const password = ' pass+& '

function cookie(response, name = 'redmine_wrapper') {
	return response.headers.getSetCookie().find(value => value.startsWith(name + '='))?.split(';')[0]
}

async function setup(t) {
	const { url, database, outdated, auth, sessions } = await startFixture(t, { yandex: true })
	const db = new DatabaseSync(database)

	t.after(() => db.close())

	function post(path, body = {}, cookie = '', origin = url) {
		return fetch(url + '/api/auth/' + path, {
			method: 'POST', headers: { origin, 'content-type': 'application/json', cookie }, body: JSON.stringify(body)
		})
	}

	const get = (path, cookie = '') => fetch(url + path, { redirect: 'manual', headers: { cookie } })

	const session = async token => (await get('/api/auth/session', token)).json()

	async function start(mode = 'login', current = '', issue = '123', source) {
		const userId = mode === 'link' ? (await session(current)).user.id : undefined
		const response = await post('yandex/start', { mode, issue, userId, source }, current)

		assert.equal(response.status, 200)
		assert.match(response.headers.get('cache-control'), /no-store/)
		assert.match(response.headers.get('set-cookie'), /HttpOnly/i)
		assert.match(response.headers.get('set-cookie'), /SameSite=Lax/i)

		const { url: location } = await response.json()
		const authorize = new URL(location)
		const query = authorize.searchParams
		const flow = cookie(response, 'yandex_flow')

		assert.equal(authorize.origin + authorize.pathname, 'https://oauth.yandex.ru/authorize')
		assert.equal(query.get('response_type'), 'code')
		assert.equal(query.get('redirect_uri'), url + '/api/auth/yandex/callback')
		assert.equal(query.get('client_id'), 'test-app')
		assert.equal(query.get('scope'), 'login:info')
		assert.equal(query.get('code_challenge_method'), 'S256')
		assert.ok(query.get('state').length >= 32)
		assert.doesNotMatch(location, /code_verifier|test-secret/)
		assert.ok(flow)
		assert.ok(!flow.includes(query.get('state')))

		function finish(id, browser = flow, session = current, state = query.get('state')) {
			const result = id ? 'code=' + id + '.' + query.get('code_challenge') : 'error=access_denied'

			return get('/api/auth/yandex/callback?' + result + '&state=' + state, [browser, session].filter(Boolean).join('; '))
		}

		finish.flow = flow

		return finish
	}

	async function linked(login = 'first') {
		const token = cookie(await post('login', { login, password }))
		const link = await start('link', token)

		assert.equal((await link('101')).headers.get('location'), '/tasks/123')

		return token
	}

	return { db, post, get, session, start, outdated, auth, sessions, linked }
}

test('OAuth requires a valid origin, an authenticated profile for linking and a pending form for confirmation', async t => {
	const { post, get } = await setup(t)

	assert.equal((await post('yandex/start', { mode: 'link' })).status, 401)
	assert.equal((await post('yandex/start', { mode: 'login' }, '', 'https://other.invalid')).status, 403)
	assert.equal((await get('/login/yandex/link-account')).headers.get('location'), '/login')
})

test('OAuth start and cancellation enforce the same request size limit', async t => {
	const { post } = await setup(t)
	const oversized = 'x'.repeat(16384)

	assert.equal((await post('yandex/start', { mode: 'login', issue: oversized })).status, 413)
	assert.equal((await post('yandex/cancel', { reference: oversized })).status, 413)
})

test('OAuth rejects a missing browser cookie, a wrong state and an expired request', async t => {
	const { start, db } = await setup(t)
	const noCookie = await start()
	const wrongState = await start()
	const expired = await start()

	assert.equal((await noCookie('101', '')).headers.get('location'), '/login?yandex=expired')
	assert.equal((await wrongState('101', undefined, '', 'bad')).headers.get('location'), '/login?yandex=expired')

	db.exec('UPDATE yandex_flows SET expires_at = 1')
	assert.equal((await expired('101')).headers.get('location'), '/login?yandex=expired')
	assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 0)
})

test('a profile for another OAuth client is rejected and its state cannot be reused', async t => {
	const { start } = await setup(t)
	const finish = await start()
	const rejected = await finish('999')

	assert.equal(rejected.headers.get('location'), '/login?yandex=failed&issue=123')
	assert.equal(cookie(rejected), undefined)
	assert.equal(cookie(rejected, 'yandex_flow'), undefined)

	const replay = await finish('101')

	assert.equal(replay.headers.get('location'), '/login?yandex=expired')
	assert.equal(cookie(replay), undefined)
})

test('password login, skip, authenticated link, automatic login and revocation', async t => {
	const { post, start, db, session, get } = await setup(t)
	const login = await post('login', { login: 'first', password })
	const first = cookie(login)

	assert.equal((await login.json()).offerYandex, true)
	assert.equal((await post('yandex/skip', { userId: 42 }, first)).status, 204)

	const again = await post('login', { login: 'second', password })
	const second = cookie(again)

	assert.ok(!(await again.json()).offerYandex)

	const changed = await start('link', first)

	assert.doesNotMatch((await changed('101', undefined, second)).headers.get('location'), /^\/tasks/)
	assert.equal((await session(first)).yandex.linked, false)

	const cancel = await start('link', first)

	assert.match((await cancel(null)).headers.get('location'), /cancelled/)
	assert.equal((await session(first)).user.id, 42)

	const link = await start('link', first)

	assert.equal((await link('101')).headers.get('location'), '/tasks/123')
	assert.equal((await session(first)).yandex.linked, true)
	assert.equal((await post('logout', {}, first)).status, 204)

	const finish = await start()
	const result = await finish('101')
	const auto = cookie(result)

	assert.equal(result.headers.get('location'), '/tasks/123')
	assert.equal((await session(auto)).user.id, 42)
	assert.equal((await get('/api/issues?scope=mine', auto)).status, 200)
	assert.equal(db.prepare("SELECT count(*) AS n FROM sessions WHERE method = 'yandex'").get().n, 1)
	assert.equal((await post('yandex/unlink', { userId: 42 }, second)).status, 200)
	assert.equal((await session(auto)).user, null)
	assert.equal((await session(second)).yandex.linked, false)
	assert.equal((await session(second)).user.id, 42)
})

test('cancelling a link returns to the original screen and keeps the issue', async t => {
	const { post, start, get } = await setup(t)
	const token = cookie(await post('login', { login: 'first', password }))

	for (const [source, path, label] of [
		['profile', '/profile/sign-in', 'Вернуться к задачам'],
		['first-login', '/login/yandex/first-login', 'Пропустить'],
		['https://other.invalid/', '/login/yandex/first-login', 'Пропустить']
	]) {
		const finish = await start('link', token, '42', source)
		const location = (await finish(null)).headers.get('location')

		assert.equal(location, path + '?yandex=cancelled&issue=42')
		assert.ok((await (await get(location, token)).text()).includes(label))
	}
})

test('password confirmation lasts 15 minutes on this device and is checked again after OAuth', async t => {
	const { post, start, session, db, sessions, outdated } = await setup(t)
	const current = cookie(await post('login', { login: 'first', password }))
	const other = cookie(await post('login', { login: 'first', password }))

	db.exec('UPDATE sessions SET created_at = unixepoch() - 840')
	assert.equal((await session(current)).yandex.needsPassword, false)

	const finish = await start('link', current, '123', 'profile')

	db.exec('UPDATE sessions SET created_at = unixepoch() - 900')
	assert.equal((await finish('101')).headers.get('location'), '/profile/sign-in?yandex=reauth&issue=123')
	assert.equal((await session(current)).yandex.linked, false)
	assert.equal((await session(current)).yandex.needsPassword, true)
	assert.equal((await post('yandex/start', { mode: 'link', userId: 42 }, current)).status, 428)
	assert.equal((await post('yandex/skip', { userId: 42 }, current)).status, 204)

	assert.equal((await post('reauth', { userId: 42, password })).status, 401)
	assert.equal((await post('reauth', { userId: 42, password }, current, 'https://other.invalid')).status, 403)
	assert.equal((await post('reauth', { userId: 43, password }, current)).status, 409)
	assert.equal((await post('reauth', { userId: 42, password: 'bad' }, current)).status, 422)

	// Redmine мог сменить пароль после входа. Совпадения с сохранённым паролем недостаточно.
	outdated.add('first')
	assert.equal((await post('reauth', { userId: 42, password }, current)).status, 422)
	assert.equal((await session(current)).yandex.needsPassword, true)
	outdated.clear()

	const response = await post('reauth', { userId: 42, password }, current)
	const renewed = cookie(response)

	assert.equal(response.status, 204)
	assert.ok(renewed && renewed !== current)
	assert.equal((await session(current)).user, null)
	assert.equal((await session(renewed)).yandex.needsPassword, false)
	assert.equal((await session(other)).yandex.needsPassword, true)
	assert.equal(sessions.size, 2)

	const link = await start('link', renewed)

	assert.equal((await link('101')).headers.get('location'), '/tasks/123')
	assert.equal((await post('yandex/unlink', { userId: 42 }, other)).status, 428)
	assert.equal((await session(other)).yandex.linked, true)
	assert.equal((await post('yandex/unlink', { userId: 42 }, renewed)).status, 200)
	assert.equal((await session(renewed)).user.id, 42)
})

test('signing out during password confirmation cancels the renewal', { timeout: 10000 }, async t => {
	const { post, auth, sessions, db } = await setup(t)
	const current = cookie(await post('login', { login: 'first', password }))
	const requested = Promise.withResolvers()
	const resume = Promise.withResolvers()

	db.exec('UPDATE sessions SET created_at = unixepoch() - 901')

	auth.beforeLogin = () => {
		requested.resolve()

		return resume.promise
	}

	const result = post('reauth', { userId: 42, password }, current)

	await Promise.race([requested.promise, result])

	try {
		assert.equal((await post('logout', {}, current)).status, 204)
	} finally {
		resume.resolve()
	}

	const response = await result

	assert.equal(response.status, 410)
	assert.equal(cookie(response), undefined)
	assert.equal(sessions.size, 0)
})

test('logout during automatic Redmine login prevents a late session and closes the new web session', { timeout: 10000 }, async t => {
	const { linked, start, auth, post, session, db, sessions } = await setup(t)
	const current = await linked()
	const finish = await start('login', current)
	const requested = Promise.withResolvers()
	const resume = Promise.withResolvers()

	auth.beforeLogin = () => {
		requested.resolve()

		return resume.promise
	}

	const result = finish('101')

	await requested.promise

	try {
		assert.equal((await post('logout', {}, current + '; ' + finish.flow)).status, 204)
		assert.equal((await session(current)).user, null)
	} finally {
		resume.resolve()
	}

	const response = await result

	assert.equal(response.headers.get('location'), '/login?yandex=expired&issue=123')
	assert.equal(cookie(response), undefined)
	assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
	assert.equal(sessions.size, 0)
})

test('a stale sign-in settings page cannot change another Redmine account', async t => {
	const { post, start, session, db } = await setup(t)
	const first = cookie(await post('login', { login: 'first', password }))
	const userId = (await session(first)).user.id
	const second = cookie(await post('login', { login: 'another', password }, first))

	assert.equal((await session(second)).user.id, 43)

	for (const body of [{ userId }, {}]) {
		assert.equal((await post('yandex/start', { mode: 'link', ...body }, second)).status, 409)
		assert.equal((await post('yandex/skip', body, second)).status, 409)
	}

	assert.equal(db.prepare('SELECT yandex_prompted_at FROM users WHERE redmine_user_id = 43').get().yandex_prompted_at, null)

	const link = await start('link', second)

	assert.equal((await link('202')).headers.get('location'), '/tasks/123')
	assert.equal((await post('yandex/unlink', { userId }, second)).status, 409)
	assert.equal((await post('yandex/unlink', {}, second)).status, 409)
	assert.equal((await session(second)).yandex.linked, true)
})

test('two devices can use the same saved credentials concurrently', { timeout: 10000 }, async t => {
	const { linked, start, auth, session } = await setup(t)

	await linked()

	const [first, second] = await Promise.all([start(), start()])
	const ready = Promise.withResolvers()
	let waiting = 0

	auth.beforeLogin = () => {
		if (++waiting === 2) {
			ready.resolve()
		}

		return ready.promise
	}

	const results = await Promise.all([first('101'), second('101')])

	for (const response of results) {
		assert.equal(response.headers.get('location'), '/tasks/123')
		assert.equal((await session(cookie(response))).user.id, 42)
	}
})

test('Redmine cookie rotation preserves the password confirmation state of a Yandex session', async t => {
	const { linked, start, post, get, session } = await setup(t)

	await linked('webonly')

	const finish = await start()
	const token = cookie(await finish('101'))

	assert.equal((await get('/api/issues?scope=mine', token)).status, 200)
	assert.equal((await session(token)).yandex.needsPassword, true)

	const renewed = cookie(await post('reauth', { userId: 42, password }, token))

	assert.equal((await get('/api/issues?scope=mine', renewed)).status, 200)
	assert.equal((await session(renewed)).yandex.needsPassword, false)
	assert.deepEqual(await (await post('yandex/unlink', { userId: 42 }, renewed)).json(), { signedOut: true })
})

test('automatic login replaces a rotated Redmine API key', async t => {
	const { linked, start, auth, get } = await setup(t)

	await linked('revoked')
	auth.apiKey = 'fixture-first'

	const finish = await start()
	const token = cookie(await finish('101'))

	assert.equal((await get('/api/issues?scope=mine', token)).status, 200)
})

for (const [step, status] of [['loginStatus', 403], ['basicStatus', 401], ['basicStatus', 403]]) {
	test(`Redmine ${step} ${status} stops automatic use of saved credentials`, async t => {
		const { linked, start, auth, db } = await setup(t)

		await linked('basic')
		auth[step] = status

		const finish = await start()

		assert.equal((await finish('101')).headers.get('location'), '/login/yandex/link-account')
		assert.equal(db.prepare('SELECT status FROM redmine_credentials').get().status, 'reauth_required')
		delete auth[step]

		const again = await start()

		assert.equal((await again('101')).headers.get('location'), '/login/yandex/link-account')
	})
}

test('restoring blocked credentials revokes only the old sessions of this account', async t => {
	const { linked, start, post, get, session, auth } = await setup(t)
	const first = await linked()
	const finish = await start()
	const second = cookie(await finish('101'))
	const other = cookie(await post('login', { login: 'another', password }))

	assert.equal((await session(first)).user.id, 42)
	assert.equal((await session(second)).user.id, 42)

	auth.loginStatus = 403

	const retry = await start()

	assert.equal((await retry('101')).headers.get('location'), '/login/yandex/link-account')
	assert.equal((await get('/api/issues', first)).status, 401)
	delete auth.loginStatus

	const recovered = cookie(await post('login', { login: 'first', password }))

	assert.equal((await get('/api/issues', recovered)).status, 200)
	assert.equal((await session(other)).user.id, 43)

	for (const token of [first, second]) {
		assert.equal((await get('/api/issues', token)).status, 401)
		assert.equal((await session(token)).user, null)
	}
})

test('inactive credentials allow password confirmation but block API access and automatic login', async t => {
	const { db, linked, get, start, post } = await setup(t)
	const current = await linked()

	db.exec("UPDATE redmine_credentials SET status = 'reauth_required'")
	assert.equal((await get('/api/issues?scope=mine', current)).status, 401)

	const finish = await start()

	assert.equal((await finish('101')).headers.get('location'), '/login/yandex/link-account')

	const confirmed = await post('reauth', { userId: 42, password }, current)

	assert.equal(confirmed.status, 204)
	assert.equal((await get('/api/issues?scope=mine', cookie(confirmed))).status, 200)
})

test('unreadable credentials keep the Yandex binding and require a fresh Redmine login', async t => {
	const { db, linked, get, start, post, sessions } = await setup(t)
	const current = await linked()

	db.exec("UPDATE redmine_credentials SET encrypted_data = x'00'")
	assert.equal((await get('/api/issues?scope=mine', current)).status, 401)
	assert.equal((await post('reauth', { userId: 42, password }, current)).status, 401)

	const finish = await start()
	const response = await finish('101')

	assert.equal(response.headers.get('location'), '/login/yandex/link-account')
	assert.equal(sessions.size, 1)

	const flow = cookie(response, 'yandex_flow')
	const { reference, reauth } = await (await get('/api/auth/yandex/pending', flow)).json()

	assert.equal(reauth, true)
	assert.equal((await post('yandex/confirm', { login: 'another', password, reference }, flow)).status, 409)
	assert.equal((await post('yandex/confirm', { login: 'first', password, reference }, flow)).status, 200)
})

test('a temporary Redmine error leaves automatic login available', async t => {
	const { linked, start, auth } = await setup(t)

	await linked()
	auth.loginStatus = 503

	const first = await start()

	assert.equal((await first('101')).headers.get('location'), '/login?yandex=failed&issue=123')
	delete auth.loginStatus

	const again = await start()

	assert.equal((await again('101')).headers.get('location'), '/tasks/123')
})

test('unlink closes Redmine sessions on every Yandex device and keeps password sessions', async t => {
	const { linked, start, post, sessions, session } = await setup(t)
	const current = await linked()
	const original = [...sessions.keys()]
	const devices = []

	for (let i = 0; i < 2; i++) {
		const finish = await start()

		devices.push(cookie(await finish('101')))
	}

	assert.equal(sessions.size, 3)
	assert.equal((await post('yandex/unlink', { userId: 42 }, current)).status, 200)
	assert.deepEqual([...sessions.keys()], original)
	assert.equal((await session(current)).user.id, 42)
	for (const token of devices) assert.equal((await session(token)).user, null)
})

test('unlink from a Yandex session signs out locally even when Redmine logout fails', async t => {
	const { linked, start, post, session } = await setup(t)
	const passwordSession = await linked('offline')
	const finish = await start()
	const token = cookie(await finish('101'))

	assert.equal((await session(token)).yandex.needsPassword, true)
	assert.equal((await post('yandex/unlink', { userId: 42 }, token)).status, 428)

	const renewed = cookie(await post('reauth', { userId: 42, password }, token))
	const response = await post('yandex/unlink', { userId: 42 }, renewed)

	assert.deepEqual(await response.json(), { signedOut: true })
	assert.equal((await session(renewed)).user, null)
	assert.equal((await session(token)).user, null)
	assert.equal((await session(passwordSession)).yandex.linked, false)
})

test('new Yandex account requires confirmed Redmine credentials and cannot overwrite a binding', async t => {
	const { post, get, db, start, session, outdated } = await setup(t)
	const finish = await start()
	const result = await finish('201')
	const flow = cookie(result, 'yandex_flow')

	assert.equal(result.headers.get('location'), '/login/yandex/link-account')
	assert.equal(cookie(result), undefined)
	assert.equal((await session(flow)).user, null)
	assert.equal((await get('/api/issues?scope=mine', flow)).status, 401)
	assert.equal((await get('/login/yandex/link-account', flow)).status, 200)
	assert.equal(cookie(await finish('201'), 'yandex_flow'), undefined)

	const { reference } = await (await get('/api/auth/yandex/pending', flow)).json()
	const fields = { login: 'new', password, reference }

	assert.ok(reference)
	assert.equal((await post('yandex/confirm', fields)).status, 410)
	assert.equal((await post('yandex/confirm', { ...fields, password: 'bad' }, flow)).status, 401)
	assert.equal((await post('yandex/confirm', { ...fields, reference: 'wrong' }, flow)).status, 410)

	const success = await post('yandex/confirm', fields, flow)

	assert.equal(success.status, 200)
	assert.equal((await success.json()).destination, '/tasks/123')
	assert.equal((await session(cookie(success))).user.id, 42)
	assert.equal((await session(cookie(success))).yandex.needsPassword, false)
	assert.equal((await post('yandex/confirm', fields, flow)).status, 410)

	const other = await start()
	const conflict = cookie(await other('202'), 'yandex_flow')
	const pending = await (await get('/api/auth/yandex/pending', conflict)).json()

	assert.equal((await post('yandex/confirm', { ...fields, reference: pending.reference }, conflict)).status, 409)
	assert.equal(db.prepare('SELECT yandex_id FROM users').get().yandex_id, '201')

	outdated.add('new')

	const stale = await start()

	assert.equal((await stale('201')).headers.get('location'), '/login/yandex/link-account')
	assert.equal(db.prepare('SELECT status FROM redmine_credentials').get().status, 'reauth_required')
	outdated.clear()

	const reauth = await start()
	const retry = cookie(await reauth('201'), 'yandex_flow')
	const saved = await (await get('/api/auth/yandex/pending', retry)).json()

	assert.equal(saved.reauth, true)
	assert.equal((await post('yandex/confirm', { login: 'another', password, reference: saved.reference }, retry)).status, 409)
	assert.equal((await post('yandex/confirm', { ...fields, reference: saved.reference }, retry)).status, 200)
	assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1)
	assert.equal(db.prepare('SELECT status FROM redmine_credentials').get().status, 'active')
})

test('cancelling a pending link invalidates the form and never redirects off-site', async t => {
	const { post, get, start } = await setup(t)
	const finish = await start('login', '', 'https://other.invalid/')
	const flow = cookie(await finish('301'), 'yandex_flow')
	const { reference, issue } = await (await get('/api/auth/yandex/pending', flow)).json()

	assert.equal(issue, undefined)
	assert.equal((await post('yandex/cancel', { reference }, flow, 'https://other.invalid')).status, 403)
	assert.equal((await post('yandex/cancel', { reference }, flow)).status, 204)
	assert.equal((await post('yandex/confirm', { login: 'test', password, reference }, flow)).status, 410)
	assert.equal((await get('/login/yandex/link-account', flow)).headers.get('location'), '/login')
})
