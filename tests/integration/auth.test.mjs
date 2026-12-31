import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { request } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('password and Yandex login use the public HTTP or HTTPS origin on a LAN host', async t => {
	const { url } = await startFixture(t, { yandex: true })
	const host = '192.168.1.10:3000'

	for (const protocol of ['http', 'https']) {
		const origin = protocol + '://' + host
		const headers = { host, origin, 'content-type': 'application/json' }

		async function post(path, body) {
			const req = request(url + '/api/auth/' + path, { method: 'POST', headers })

			req.end(JSON.stringify(body))

			const [res] = await once(req, 'response')

			assert.equal(res.statusCode, 200)
			assert.equal(res.headers['set-cookie'][0].includes('; Secure'), protocol === 'https')

			return new Response(res).json()
		}

		const login = await post('login', { login: 'first', password: ' pass+& ' })
		const yandex = await post('yandex/start', { mode: 'login' })

		assert.equal(login.user.id, 42)
		assert.equal(new URL(yandex.url).searchParams.get('redirect_uri'), origin + '/api/auth/yandex/callback')
	}
})

test('Redmine password login through the built Nuxt server', { timeout: 30000 }, async t => {
	const { url, database, sessions, auth } = await startFixture(t)

	/** Отправляет JSON в тестовый обработчик авторизации с заданными cookie и источником запроса. */
	function post(path, body, cookie = '', origin = url) {
		return fetch(url + '/api/auth/' + path, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', origin, cookie },
			body: JSON.stringify(body)
		})
	}

	/** Запрашивает профиль по cookie и проверяет, что ответ с данными сессии нельзя кешировать. */
	async function session(cookie) {
		const response = await fetch(url + '/api/auth/session', { headers: { cookie } })

		assert.match(response.headers.get('cache-control'), /no-store/)

		return response.json()
	}

	/** Входит под тестовой учётной записью, проверяет параметры выданной cookie и возвращает её для следующих запросов. */
	async function signIn(login, previous) {
		const response = await post('login', { login, password: ' pass+& ' }, previous)

		assert.equal(response.status, 200)
		assert.deepEqual(await response.json(), { user: { id: 42, name: 'Test User' } })

		const cookies = response.headers.getSetCookie()

		assert.equal(cookies.length, 1)
		assert.match(cookies[0], /HttpOnly/i)
		assert.match(cookies[0], /SameSite=Lax/i)
		assert.doesNotMatch(cookies[0], /_redmine_session|fixture-/)

		return cookies[0].split(';')[0]
	}

	await t.test('rejects invalid input, foreign origins, a repeated login form, required password changes and inconsistent identity', async () => {
		for (const [login, password, status, origin] of [
			['', 'a', 400],
			['test', 123, 400],
			['test', ' pass+& ', 403, 'https://other.invalid'],
			['test', 'bad', 401],
			['change-password', ' pass+& ', 403],
			['basic-no-key', ' pass+& ', 502],
			['basic-blank-key', ' pass+& ', 502],
			['foreign-profile', ' pass+& ', 502],
			['mismatch', ' pass+& ', 502],
			['broken-redirect', ' pass+& ', 502],
			['redirect', ' pass+& ', 502]
		]) {
			const res = await post('login', { login, password }, '', origin)

			assert.equal(res.status, status, login)
			assert.equal(res.headers.get('set-cookie'), null)
			assert.doesNotMatch(await res.text(), /fixture-|authenticity_token|pass\+|_redmine_session/)
			assert.equal(sessions.size, 0, login)
		}

		const db = new DatabaseSync(database, { readOnly: true })

		for (const table of ['users', 'redmine_credentials', 'sessions']) assert.equal(db.prepare('SELECT count(*) AS n FROM ' + table).get().n, 0)
		db.close()
	})

	await t.test('rejects a malformed API key and closes only the new Redmine session', async () => {
		const current = await signIn('existing')
		const before = new Map(sessions)

		auth.apiKey = 'secret-marker\ninvalid'

		try {
			const response = await post('login', { login: 'test', password: ' pass+& ' }, current)

			assert.equal(response.status, 502)
			assert.equal(response.headers.get('set-cookie'), null)
			assert.doesNotMatch(await response.text(), /secret-marker/)
			assert.deepEqual(sessions, before)
			assert.equal((await session(current)).user.id, 42)
		} finally {
			delete auth.apiKey
			await post('logout', {}, current)
		}
	})

	await t.test('rotates tokens, isolates devices, encrypts stored secrets and logs out only one session', async () => {
		const first = await signIn(' test ')
		const active = sessions.size
		const second = await signIn('test', first)

		assert.equal(sessions.size, active)

		const other = await signIn('basic')

		assert.notEqual(first, second)
		assert.deepEqual(await session(first), { user: null })
		assert.deepEqual(await session(second), { user: { id: 42, name: 'Test User' } })

		const db = new DatabaseSync(database)

		t.after(() => db.close())

		const rows = db.prepare('SELECT * FROM sessions').all()

		assert.equal(rows.length, 2)

		const credentials = db.prepare('SELECT encrypted_data FROM redmine_credentials').all()

		assert.equal(credentials.length, 1)
		assert.doesNotMatch(Buffer.from(credentials[0].encrypted_data).toString(), / pass\+& |fixture-|basic/)

		for (const row of rows) {
			assert.doesNotMatch(Buffer.from(row.encrypted_cookies).toString(), /_redmine_session|Test User/)
			assert.notEqual(Buffer.from(row.token_hash).toString('base64url'), second.split('=')[1])
		}

		assert.equal((await post('logout', {}, second, 'https://other.invalid')).status, 403)

		const count = sessions.size

		assert.equal((await post('logout', {}, second)).status, 204)
		assert.equal(sessions.size, count - 1)
		assert.deepEqual(await session(second), { user: null })
		assert.equal((await session(other)).user.id, 42)
		assert.equal((await post('logout', {}, other)).status, 204)
		assert.equal(sessions.size, count - 2)
	})

	await t.test('the home page takes signed-in users to their tasks and still allows explicit reauthentication', async () => {
		const cookie = await signIn('returning')

		/** Открывает страницу с тестовой cookie без перехода по редиректу, чтобы проверить статус и адрес назначения. */
		const open = (path, token) => fetch(url + path, { redirect: 'manual', headers: { cookie: token } })

		const home = await open('/', cookie)

		assert.equal(home.status, 302)
		assert.equal(home.headers.get('location'), '/tasks')
		assert.equal((await open('/login', cookie)).status, 200)
		assert.equal((await post('logout', {}, cookie)).status, 204)
		assert.equal((await open('/', cookie)).status, 200)
	})

	await t.test('refuses substituted or expired session data', async () => {
		const token = await signIn('alice')
		const other = await signIn('alice')
		const db = new DatabaseSync(database)

		t.after(() => db.close())

		/** Вычисляет хеш токена из тестовой cookie для поиска нужной строки при проверке подмены сессии. */
		const hash = cookie => createHash('sha256').update(cookie.split('=')[1]).digest()

		db.prepare('UPDATE sessions SET encrypted_cookies = (SELECT encrypted_cookies FROM sessions WHERE token_hash = ?) WHERE token_hash = ?').run(hash(token), hash(other))
		assert.equal((await session(token)).user.id, 42)
		assert.deepEqual(await session(other), { user: null })
		db.exec('UPDATE sessions SET created_at=1, expires_at=2')
		assert.deepEqual(await session(token), { user: null })
		assert.deepEqual(await session(other), { user: null })
	})

	await t.test('local logout works even when Redmine returns an error', async () => {
		const cookie = await signIn('offline')

		assert.equal((await post('logout', {}, cookie)).status, 204)
		assert.deepEqual(await session(cookie), { user: null })
	})

	await t.test('rejects repeated attempts per login without blocking other users', async () => {
		for (let i = 0; i < 6; i++) {
			assert.equal((await post('login', { login: 'rate', password: 'bad' })).status, 401)
		}

		const blocked = await post('login', { login: ' RATE ', password: 'bad' })

		assert.equal(blocked.status, 429)
		assert.ok(Number(blocked.headers.get('retry-after')) > 0)
		assert.equal((await post('login', { login: 'other', password: 'bad' })).status, 401)
	})
})
