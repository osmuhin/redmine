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

/**
 * Запускает локальную имитацию Redmine и собранный сервер Nuxt с временной SQLite и отдельным ключом.
 * После теста останавливает оба сервера и удаляет временный каталог.
 *
 * @returns Адрес приложения, путь к БД, веб-сессии и журнал обращений к тестовому Redmine.
 */
export async function startFixture(t, { yandex = false, onRequest } = {}) {
	const sessions = new Map()
	const requests = []
	const outdated = new Set()
	const auth = {}
	const download = { send: response => response.end('test document') }
	const assignment = { id: 45, writes: [] }
	const status = { id: 1, writes: [], options: ['Новая', 'В работе', 'Решена'] }

	const issues = [
		{ id: 197132, subject: 'Primary test issue', author: { name: 'Author' }, tracker: { name: 'Ошибка' }, priority: { name: 'Обычная' }, status: { name: 'К выкладке' }, project: { name: 'Test' }, updated_on: '2026-12-01T22:15:00Z', due_date: '2026-12-29', description: 'private description' },
		{ id: 1842, subject: 'Actual secondary issue', priority: { name: 'Второстепенная' }, status: { name: 'На согласовании' } },
		{ id: 123, subject: 'Other priority', priority: { name: 'Низкая' } }
	]

	const upstream = createServer(async (req, res) => {
		const cookie = req.headers.cookie ?? ''
		const ticket = cookie.match(/_redmine_session=([\w-]+)/)?.[1]
		const login = sessions.get(ticket)
		let data = ''

		for await (const chunk of req) data += chunk

		const body = new URLSearchParams(data)
		const url = new URL(req.url, 'http://localhost')
		const key = req.headers['x-redmine-api-key']
		const as = key?.startsWith('fixture-') ? key.slice(8) : login
		const detail = url.pathname.match(/^\/rm\/issues\/(\d+)\.json$/)

		onRequest?.({ as, method: req.method, path: url.pathname })

		if (url.pathname === '/rm/issues/701') {
			if (!login) return res.writeHead(401).end()

			const options = status.options.map((name, i) => `<option value="${i + 1}" ${status.id === i + 1 ? 'selected' : ''}>${name}</option>`).join('')

			const profile = login === 'another' ? account.replace('users/42', 'users/43') : account

			return res.end(profile + `<form id="issue-form" action="/rm/issues/701" method="post">
				<input name="_method" value="patch">
				<select name="issue[assigned_to_id]" ${assignment.disabled ? 'disabled' : ''}>
					<option value=""></option>
					<option value="42">&lt;&lt; я &gt;&gt;</option>
					${[42, 43, 44, 45, 46].map(id => `<option value="${id}" ${assignment.id === id ? 'selected' : ''}>User ${id}</option>`).join('')}
					<optgroup disabled><option value="99">Hidden</option></optgroup>
				</select>
				<select name="issue[status_id]" ${status.disabled ? 'disabled' : ''}>${options}<option value="99" disabled>Нет доступа</option></select>
			</form>`)
		}

		if (detail) {
			requests.push({ as, params: Object.fromEntries(url.searchParams) })

			const id = Number(detail[1])

			if (!as || as === 'another') {
				return res.writeHead(403).end('hidden-field')
			}

			if (id === 701) {
				if (req.method === 'PUT') {
					const payload = JSON.parse(data)

					if ('assigned_to_id' in payload.issue) {
						if (assignment.disabled || payload.issue.assigned_to_id === 99) return res.writeHead(403).end('hidden-field')

						assignment.writes.push(payload)

						assignment.id = payload.issue.assigned_to_id

						if (assignment.interrupt) return res.destroy()

						return res.writeHead(204).end()
					}

					if (status.disabled || payload.issue.status_id === 99) return res.writeHead(403).end('hidden-field')

					status.writes.push(payload)

					if (status.reject) return res.writeHead(422).end('hidden-field')
					if (!status.ignore) status.id = payload.issue.status_id
					if (status.interrupt) return res.destroy()

					return res.writeHead(204).end()
				}

				return res.end(JSON.stringify({ issue: {
					id, subject: 'Status test', status: { id: status.id, name: status.options[status.id - 1] },
					author: { id: 43, name: 'User 43' },
					assigned_to: assignment.id ? { id: assignment.id, name: 'User ' + assignment.id } : null,
					journals: [...status.writes, ...assignment.writes].map((_, index) => ({ id: index + 1, user: { id: 44, name: 'User 44' }, notes: 'Updated' }))
				} }))
			}

			if (id === 404) {
				return res.writeHead(404).end('hidden-field')
			}

			if (id === 500) {
				return res.writeHead(302, { location: '/rm/login' }).end()
			}

			if (id === 501) {
				return res.end(JSON.stringify({ issue: { id: 1842, subject: 'hidden-field' } }))
			}

			if (id === 502) {
				return res.end(JSON.stringify({ issue: { id, subject: 'Invalid file', attachments: [{ id: 5, filename: '..' }] } }))
			}

			if (id === 503 || id === 504) {
				const journals = id === 503 ? {} : [{ id: 1, notes: 42 }]

				return res.end(JSON.stringify({ issue: { id, subject: 'Invalid history', journals } }))
			}

			if (id === 505) {
				return res.end(JSON.stringify({ issue: { id, subject: 'Invalid files', attachments: { name: 'hidden-field' } } }))
			}

			if (id === 506) {
				return res.end(JSON.stringify({ issue: { id, subject: 'Invalid author', journals: [{ id: 1, user: { name: { secret: 'hidden-field' } } }] } }))
			}

			if (id === 123 || id === 456) {
				return res.end(JSON.stringify({ issue: { id, subject: id === 123 ? 'Child issue' : 'Linked issue' } }))
			}

			const issue = {
				...issues[0], id, subject: id === 1842 ? 'Actual secondary issue' : 'Primary test issue',
				project: { id: 12, name: 'Test' }, author: { name: 'Author', api_key: 'hidden-field' },
				description: 'Real description\n<script>alert(1)</script>', created_on: '2026-01-02T10:00:00Z',
				assigned_to: { id: 42, name: 'Developer' }, watchers: [{ name: 'Tester' }],
				done_ratio: 65, estimated_hours: 0, spent_hours: 1.25, custom_fields: [{ id: 4, name: 'Platform', value: ['A', 'B'] }],
				attachments: [{ id: 5, filename: 'fixture.txt', filesize: 13, content_url: 'https://other.invalid/hidden-field' }],
				children: [{ id: 123, subject: 'Child issue' }],
				relations: [{ issue_id: 456, issue_to_id: id, relation_type: 'blocks' }],
				journals: [{ id: 17, user: { name: 'Tester' }, notes: 'A real note', private_notes: true, created_on: '2026-01-04T10:30:00Z',
					details: [{ property: 'attr', name: 'status_id', old_value: '1', new_value: '2' }] },
				{ id: 18, user: { id: 42, name: 'Different name' }, notes: '', details: [
					{ property: 'attr', name: 'done_ratio', old_value: '40', new_value: '65' },
					{ property: 'cf', name: 4, new_value: 'B' },
					{ property: 'attr', name: 'assigned_to_id', old_value: '99', new_value: '42' }
				] }]
			}

			return res.end(JSON.stringify({ issue }))
		}

		if (url.pathname === '/rm/projects/12.json') {
			return res.end(JSON.stringify({ project: { id: 12, description: 'Live project' } }))
		}

		if (url.pathname === '/rm/issue_statuses.json') {
			return res.end(JSON.stringify({ issue_statuses: [{ id: 1, name: 'Новая' }, { id: 2, name: 'В работе' }] }))
		}

		if (url.pathname === '/rm/attachments/download/5/fixture.txt' && as === 'first') {
			return download.send(res)
		}

		if (url.pathname === '/rm/issues.json' && url.searchParams.has('issue_id')) {
			return res.end(JSON.stringify({ offset: 0, total_count: 2, issues: [
				{ id: 123, subject: 'Child issue', status: { name: 'Новая' }, done_ratio: 10 },
				{ id: 456, subject: 'Linked issue', author: { name: 'Reviewer' } }
			] }))
		}

		if (url.pathname === '/rm/time_entries.json') {
			requests.push({ as, params: Object.fromEntries(url.searchParams) })

			if (!as) {
				return res.writeHead(401).end()
			}

			if (as === 'nohours') {
				return res.writeHead(403).end()
			}

			const offset = Number(url.searchParams.get('offset'))
			const spent_on = url.searchParams.get('spent_on')

			const entries = [
				{ id: 1, user: { id: 42 }, spent_on, hours: 1.333, comments: 'private' },
				{ id: 2, user: { id: 43 }, spent_on, hours: 8 },
				{ id: 3, user: { id: 42 }, spent_on: '2021-12-01', hours: 7 },
				{ id: 4, user: { id: 42 }, spent_on, hours: '0.25' }
			]

			return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
				total_count: entries.length, offset, limit: 2, time_entries: entries.slice(offset, offset + 2)
			}))
		}

		if (url.pathname === '/rm/issues.json') {
			requests.push({ as, params: Object.fromEntries(url.searchParams), cookie: !!cookie })

			if (!as || as === 'revoked') {
				return res.writeHead(401).end()
			}

			if (as === 'denied') {
				return res.writeHead(403).end()
			}

			if (as === 'broken') {
				return res.writeHead(503).end('private upstream error')
			}

			if (as === 'invalid-preview') {
				const issue = { id: 1, subject: 'Test', author: { name: { secret: 'private upstream error' } } }

				return res.end(JSON.stringify({ issues: [issue], offset: 0, total_count: 1 }))
			}

			if (as === 'redirected') {
				return res.writeHead(302, { location: '/rm/login' }).end()
			}

			const offset = Number(url.searchParams.get('offset'))
			const list = as === 'empty' ? [] : issues

			if (as === 'webonly') {
				const next = randomBytes(16).toString('hex')

				sessions.delete(ticket)
				sessions.set(next, as)
				res.setHeader('Set-Cookie', '_redmine_session=' + next + '; HttpOnly; Path=/rm')
			}

			return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
				total_count: list.length,
				offset: as === 'stuck' ? 0 : offset,
				limit: 2,
				issues: list.slice(offset, offset + 2)
			}))
		}

		if (req.url === '/rm/login' && req.method === 'GET') {
			res.setHeader('Set-Cookie', ['pref=ru; Path=/rm', '_redmine_session=guest; HttpOnly; Path=/rm'])

			return res.end(form)
		}

		if (req.url === '/rm/login' && req.method === 'POST' && ticket === 'guest' && cookie.includes('pref=ru') && body.get('authenticity_token') === 'a&b+=') {
			await auth.beforeLogin?.()

			if (auth.loginStatus) {
				return res.writeHead(auth.loginStatus).end()
			}

			if (outdated.has(body.get('username')) || body.get('password') !== ' pass+& ') {
				return res.end(form)
			}

			if (body.get('username') === 'change-password') {
				return res.end('<input type="password" name="new_password">')
			}

			if (body.get('username') === 'redirect') {
				return res.writeHead(307, { location: 'https://other.invalid/login' }).end()
			}

			const key = randomBytes(16).toString('hex')
			const location = body.get('username') === 'broken-redirect' ? '/rm/unavailable' : '/rm/'

			sessions.set(key, body.get('username'))

			return res.writeHead(302, { location, 'Set-Cookie': '_redmine_session=' + key + '; HttpOnly; Path=/rm' }).end()
		}

		if (login && req.url === '/rm/') {
			if (login === 'foreign-profile') {
				return res.end(account.replace('/rm/users/42', '/other/users/42'))
			}

			if (login === 'basic') {
				return res.end(account.replace('/rm/users/42', '/rm/users/42/'))
			}

			return res.end(login === 'another' ? account.replace('users/42', 'users/43') : account)
		}

		if (login && req.url === '/rm/logout' && req.method === 'POST' && body.get('authenticity_token') === 'sign-out') {
			if (login === 'offline') {
				return res.writeHead(503).end()
			}

			sessions.delete(ticket)

			return res.writeHead(302, { location: '/rm/login' }).end()
		}

		if (req.url === '/rm/users/current.json') {
			const basic = ['basic', 'basic-no-key', 'basic-blank-key']
			const username = login ?? basic.find(name => req.headers.authorization === 'Basic ' + Buffer.from(name + ': pass+& ').toString('base64'))

			if (!login && username && auth.basicStatus) {
				return res.writeHead(auth.basicStatus).end()
			}

			if (username && !basic.includes(login)) {
				const user = { id: login === 'mismatch' ? 77 : login === 'another' ? 43 : 42, login: username, firstname: 'Test', lastname: 'User' }

				if (username !== 'webonly' && username !== 'basic-no-key') {
					user.api_key = username === 'basic-blank-key' ? '   ' : 'fixture-' + username
				}

				if (auth.apiKey) {
					user.api_key = auth.apiKey
				}

				// Даже успешный Basic может вернуть свои cookies. Для выхода нужна исходная веб-сессия.
				if (req.headers.authorization) {
					res.setHeader('Set-Cookie', '_redmine_session=basic; Path=/rm; HttpOnly')
				}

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

	const options = yandex ? ['--import', './tests/integration/yandex-provider.mjs'] : []

	const app = spawn(process.execPath, [...options, '.output/server/index.mjs'], {
		env: {
			...(yandex && { YANDEX_CLIENT_ID: 'test-app', YANDEX_CLIENT_SECRET: 'test-secret' }),
			NITRO_HOST: '127.0.0.1',
			NITRO_PORT: '0',
			SQLITE_PATH: database,
			REDMINE_URL: 'http://127.0.0.1:' + upstream.address().port + '/rm',
			AUTH_ENCRYPTION_KEY: randomBytes(32).toString('base64')
		},
		stdio: ['ignore', 'pipe', 'inherit']
	})

	t.after(async () => {
		if (app.exitCode === null && app.kill()) {
			await once(app, 'exit')
		}

		rmSync(dir, { recursive: true, force: true })
	})

	for await (const line of createInterface({ input: app.stdout })) {
		const url = line.match(/Listening on (http:\/\/127\.0\.0\.1:\d+)/)?.[1]

		if (url) {
			return { url, database, sessions, requests, outdated, auth, download, status, assignment }
		}
	}

	throw new Error('Сначала выполни pnpm build')
}
