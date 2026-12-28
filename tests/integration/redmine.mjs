import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

const form = `<form action="/rm/login" method="post">
	<input type="hidden" name="authenticity_token" value="a&amp;b+="/>
	<input name="username"><input name="password" type="password">
</form>`

const account = '<meta name="csrf-token" content="sign-out"><div id="loggedas"><a href="/rm/users/42">Test</a></div>'

export async function startFixture(t) {
	const sessions = new Map()

	const upstream = createServer(async (req, res) => {
		const cookie = req.headers.cookie ?? ''
		const ticket = cookie.match(/_redmine_session=([\w-]+)/)?.[1]
		const login = sessions.get(ticket)
		let data = ''

		for await (const chunk of req) data += chunk

		const body = new URLSearchParams(data)

		if (req.url === '/rm/login' && req.method === 'GET') {
			res.setHeader('Set-Cookie', ['pref=ru; Path=/rm', '_redmine_session=guest; HttpOnly; Path=/rm'])

			return res.end(form)
		}

		if (req.url === '/rm/login' && req.method === 'POST' && ticket === 'guest' && cookie.includes('pref=ru') && body.get('authenticity_token') === 'a&b+=') {
			if (body.get('password') !== ' pass+& ') return res.end(form)
			if (body.get('username') === 'mfa') return res.end('<input name="twofa_code">')
			if (body.get('username') === 'redirect') return res.writeHead(307, { location: 'https://other.invalid/login' }).end()

			const key = randomBytes(16).toString('hex')

			sessions.set(key, body.get('username'))

			return res.writeHead(302, { location: '/rm/', 'Set-Cookie': '_redmine_session=' + key + '; HttpOnly; Path=/rm' }).end()
		}

		if (login && req.url === '/rm/') return res.end(account)

		if (login && req.url === '/rm/logout' && req.method === 'POST' && body.get('authenticity_token') === 'sign-out') {
			if (login === 'offline') return res.writeHead(503).end()

			sessions.delete(ticket)

			return res.writeHead(302, { location: '/rm/login' }).end()
		}

		if (req.url === '/rm/users/current.json') {
			const basic = 'Basic ' + Buffer.from('basic: pass+& ').toString('base64')

			if (req.headers.authorization === basic || (login && login !== 'basic')) {
				const user = { id: login === 'mismatch' ? 77 : 42, login: login ?? 'basic', firstname: 'Test', lastname: 'User', api_key: 'private-test-key' }

				return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ user }))
			}

			return res.writeHead(401, { 'Set-Cookie': '_redmine_session=; Path=/rm; Max-Age=0' }).end()
		}

		res.writeHead(404).end()
	})

	upstream.listen(0, '127.0.0.1')
	await once(upstream, 'listening')
	t.after(() => upstream.close())

	const dir = mkdtempSync(join(tmpdir(), 'redmine-test-'))
	const database = join(dir, 'test.sqlite')

	const app = spawn(process.execPath, ['.output/server/index.mjs'], {
		env: {
			NITRO_HOST: '127.0.0.1',
			NITRO_PORT: '0',
			SQLITE_PATH: database,
			REDMINE_URL: 'http://127.0.0.1:' + upstream.address().port + '/rm',
			AUTH_ENCRYPTION_KEY: randomBytes(32).toString('base64')
		},
		stdio: ['ignore', 'pipe', 'inherit']
	})

	t.after(async () => {
		if (app.exitCode === null && app.kill()) await once(app, 'exit')

		rmSync(dir, { recursive: true, force: true })
	})

	for await (const line of createInterface({ input: app.stdout })) {
		const url = line.match(/Listening on (http:\/\/127\.0\.0\.1:\d+)/)?.[1]

		if (url) return { url, database, sessions }
	}

	throw new Error('Сначала выполни pnpm build')
}
