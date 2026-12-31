import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CookieJar } from 'tough-cookie'
import { loginRedmine } from '../server/redmine/auth.ts'
import { createRedmineClient } from '../server/redmine/client.ts'
import { RedmineError } from '../server/redmine/http.ts'
import { testAccess } from './redmine-access.mjs'

const base = new URL('https://example.test/rm/')

/** Возвращает HTTP-заголовки, после которых соединение оборвалось до чтения тела. */
function interrupted(status, error = new Error('interrupted')) {
	const stream = new ReadableStream({ start: controller => controller.error(error) })

	return new Response(stream, { status })
}

/** Создаёт клиент с тестовой сессией и подменяет `fetch`, проверяя адрес каждого запроса и режим перенаправлений. */
function client(t, handler, access = {}) {
	t.mock.method(globalThis, 'fetch', async (url, init) => {
		const request = new Request(url, init)

		assert.equal(request.redirect, 'manual')
		assert.ok(request.url.startsWith(base.href))

		return handler(request.url.slice(base.href.length), request)
	})

	return createRedmineClient(testAccess(base, access))
}

test('resource methods use the personal REST key, preserve the base path and support empty 204 responses', async t => {
	const calls = []

	const rm = client(t, async (path, req) => {
		assert.equal(req.headers.get('x-redmine-api-key'), 'key-42')
		assert.equal(req.headers.has('cookie'), false)

		const body = req.body && await req.json()

		calls.push([req.method, path, body])

		if (path === 'issues.json') {
			return Response.json({ issue: { id: 5, subject: 'Test' } }, { status: 201 })
		}

		if (path === 'time_entries.json') {
			return Response.json({ time_entry: { id: 9 } }, { status: 201 })
		}

		if (path === 'issues/5/relations.json') {
			return Response.json({ relation: { id: 6 } }, { status: 201 })
		}

		if (path === 'enumerations/time_entry_activities.json') {
			return Response.json({ time_entry_activities: [{ id: 1 }] })
		}

		return new Response(null, { status: 204 })
	})

	assert.equal((await rm.issues.create({ project_id: 3, subject: 'Test' })).id, 5)
	await rm.issues.update(5, { status_id: 2 })
	await rm.watchers.add(5, 42)
	await rm.watchers.remove(5, 42)
	assert.equal((await rm.relations.add(5, 8, 'relates')).id, 6)
	await rm.relations.remove(6)
	assert.equal((await rm.timeEntries.create({ issue_id: 5, hours: 1.5 })).id, 9)
	await rm.timeEntries.update(9, { hours: 2 })
	await rm.timeEntries.remove(9)
	assert.deepEqual(await rm.dictionaries.activities(), [{ id: 1 }])
	await rm.issues.remove(5)

	assert.deepEqual(calls, [
		['POST', 'issues.json', { issue: { project_id: 3, subject: 'Test' } }],
		['PUT', 'issues/5.json', { issue: { status_id: 2 } }],
		['POST', 'issues/5/watchers.json', { user_id: 42 }],
		['DELETE', 'issues/5/watchers/42.json', null],
		['POST', 'issues/5/relations.json', { relation: { issue_to_id: 8, relation_type: 'relates' } }],
		['DELETE', 'relations/6.json', null],
		['POST', 'time_entries.json', { time_entry: { issue_id: 5, hours: 1.5 } }],
		['PUT', 'time_entries/9.json', { time_entry: { hours: 2 } }],
		['DELETE', 'time_entries/9.json', null],
		['GET', 'enumerations/time_entry_activities.json', null],
		['DELETE', 'issues/5.json', null]
	])
})

test('upload bytes and bind the returned token to the intended issue', async t => {
	const rm = client(t, async (path, req) => {
		if (req.method === 'POST') {
			assert.equal(path, 'uploads.json?filename=test+file.txt')
			assert.equal(req.headers.get('content-type'), 'application/octet-stream')
			assert.equal(await req.text(), 'test')

			return Response.json({ upload: { token: 'file-token' } }, { status: 201 })
		}

		assert.equal(path, 'issues/5.json')
		assert.deepEqual(await req.json(), { issue: { uploads: [{ token: 'file-token', filename: 'test file.txt', content_type: 'text/plain' }] } })

		return new Response(null, { status: 204 })
	})

	const upload = await rm.files.upload('test file.txt', Buffer.from('test'), 'text/plain')

	await rm.files.attach(5, [upload])
})

test('a null subject uses the issue number without hiding the rest of the list', async t => {
	const issues = [{ id: 7, subject: null }, { id: 8, subject: 'Test' }]
	const rm = client(t, () => Response.json({ issues, offset: 0, total_count: 2 }))

	assert.deepEqual((await rm.issues.list()).map(issue => issue.subject), ['Задача #7', 'Test'])
})

test('an invalid ID fails the item schema even when its subject needs a fallback', async t => {
	const issues = [{ id: '7', subject: null }]
	const rm = client(t, () => Response.json({ issues, offset: 0, total_count: 1 }))

	await assert.rejects(rm.issues.list(), { statusCode: 502, code: 'invalid_response' })
})

test('a null subject does not block a verified attachment download', async t => {
	const issue = { id: 7, subject: null, attachments: [{ id: 8, filename: 'report.txt' }] }
	const rm = client(t, path => path === 'attachments/download/8/report.txt' ? new Response('Report') : Response.json({ issue }))
	const { stream } = await rm.files.download(7, 8)

	assert.equal(await new Response(stream).text(), 'Report')
	await assert.rejects(rm.files.download(7, 9), { statusCode: 404 })
})

for (const [scenario, ids, total] of [
	['a repeated page', [1, 2, 1, 2], 4],
	['overlapping pages', [1, 2, 2, 3], 4],
	['a duplicate on one page', [1, 1, 3, 4], 4],
	['a changed total', [1, 2, 3], 3],
	['more rows than expected', [1, 2, 3, 4, 5], 4]
]) {
	test('time entries reject ' + scenario, async t => {
		const rm = client(t, (path, req) => {
			const offset = Number(new URL(req.url).searchParams.get('offset'))
			const entries = (offset === 0 ? ids.slice(0, 2) : ids.slice(2)).map(id => ({ id, user: { id: 42 }, spent_on: '2026-03-01', hours: 1 }))

			return Response.json({ time_entries: entries, offset, total_count: offset === 0 ? 4 : total })
		})

		await assert.rejects(rm.timeEntries.list(), { statusCode: 502, code: 'invalid_page' })
	})
}

test('overlapping pages still contribute new issues and keep each ID once', async t => {
	const rm = client(t, (path, req) => {
		const offset = Number(new URL(req.url).searchParams.get('offset'))
		const issues = (offset === 0 ? [1, 2] : [2, 3]).map(id => ({ id, subject: 'Test' }))

		return Response.json({ issues, offset, total_count: 4 })
	})

	assert.deepEqual((await rm.issues.list()).map(issue => issue.id), [1, 2, 3])
})

test('download rejects unexpected HTML before streaming but allows a declared HTML attachment', async t => {
	let attachment = { id: 8, filename: 'report.pdf', content_type: 'application/pdf' }

	const rm = client(t, path => {
		if (path.startsWith('issues/')) {
			return Response.json({ issue: { id: 7, subject: 'Test', attachments: [attachment] } })
		}

		const html = attachment.filename === 'report.pdf' ? '<form>Sign in</form>' : '<p>Report</p>'

		return new Response(html, { headers: { 'Content-Type': 'Text/HTML; charset=utf-8' } })
	})

	await assert.rejects(rm.files.download(7, 8), { statusCode: 502, code: 'invalid_response' })
	attachment = { id: 8, filename: 'report.html', content_type: 'text/html' }

	const { stream } = await rm.files.download(7, 8)

	assert.equal(await new Response(stream).text(), '<p>Report</p>')
})

test('download checks the decoded byte count even without a comparable Content-Length', async t => {
	const file = { id: 8, filename: 'report.txt', filesize: 3 }
	let response
	const rm = client(t, path => path.startsWith('issues/') ? Response.json({ issue: { id: 7, subject: 'Test', attachments: [file] } }) : response)

	for (const text of ['aa', 'abcd']) {
		response = new Response(text)

		const { stream } = await rm.files.download(7, 8)

		await assert.rejects(new Response(stream).arrayBuffer(), { statusCode: 502, code: 'invalid_response' })
	}

	// fetch уже распаковал тело, а Content-Length описывает сжатый файл.
	response = new Response('€', { headers: { 'content-encoding': 'gzip', 'content-length': '23' } })
	assert.equal(await new Response((await rm.files.download(7, 8)).stream).text(), '€')

	file.filesize = 0
	response = new Response('')
	assert.equal(await new Response((await rm.files.download(7, 8)).stream).text(), '')
})

test('issue history preserves field changes when Redmine returns null notes', async t => {
	const journals = [
		{ id: 1, notes: null, details: [{ property: 'attr', name: 'status_id', old_value: '1', new_value: '2' }] },
		{ id: 2, notes: 'Test' }
	]

	const rm = client(t, () => Response.json({ issue: { id: 7, subject: 'Test', journals } }))

	assert.deepEqual((await rm.issues.get(7)).journals, journals)
})

test('issue history rejects malformed fields and duplicate IDs, preserving optional fields', async t => {
	let journals
	const rm = client(t, () => Response.json({ issue: { id: 7, subject: 'Test', journals } }))

	assert.equal((await rm.issues.get(7)).journals, undefined)
	journals = [{ id: 1 }]
	assert.deepEqual((await rm.issues.get(7)).journals, journals)

	const invalid = [
		{}, [null], [{ id: 1 }, { id: 1 }], [{ id: 1, notes: 42 }],
		[{ id: 1, private_notes: 'false' }], [{ id: 1, details: {} }], [{ id: 1, details: [null] }]
	]

	for (const value of invalid) {
		journals = value
		await assert.rejects(rm.issues.get(7), { statusCode: 502, code: 'invalid_response' })
	}
})

test('issue lists and cards reject values of the wrong type before projecting display fields', async t => {
	let issue
	const rm = client(t, path => Response.json(path.startsWith('issues.json') ? { issues: [issue], total_count: 1, offset: 0 } : { issue }))
	const invalid = { statusCode: 502, code: 'invalid_response' }

	for (const fields of [
		{ subject: undefined }, { subject: 123 }, { author: { name: { secret: 'private' } } }, { updated_on: [] }, { status: 'Open' },
		{ description: {} }, { is_private: 'false' }, { done_ratio: '50' }, { parent: { id: '1' } },
		{ watchers: {} }, { watchers: [{ name: [] }] }, { custom_fields: [{ name: 'Field', value: [{}] }] },
		{ children: {} }, { children: [{ id: 2, subject: {} }] }, { relations: 'bad' }, { relations: [{ id: '2' }] }, { relations: [{ relation_type: {} }] },
		{ journals: [1] }, { journals: [{ id: 1, created_on: {} }] }, { journals: [{ id: 1, details: [{ name: 'subject', new_value: {} }] }] }
	]) {
		issue = { id: 7, subject: 'Test', ...fields }
		await assert.rejects(rm.issues.list(), invalid)
		await assert.rejects(rm.issues.get(7, undefined, 'display'), invalid)
	}
})

test('invalid file metadata cannot trigger a download and upload tokens must be strings', async t => {
	let attachments

	const rm = client(t, path => Response.json(path.startsWith('uploads.json')
		? { upload: { token: { secret: 'private' } } }
		: { issue: { id: 7, subject: 'Test', attachments } }))

	for (attachments of [{}, [{ id: 5, filename: {} }], [{ id: 5, filename: 'file.txt', content_type: [] }], [{ id: 5, filename: 'file.txt', filesize: {} }]]) {
		await assert.rejects(rm.files.download(7, 5), { statusCode: 502, code: 'invalid_response' })
	}

	assert.equal(globalThis.fetch.mock.callCount(), 4)
	await assert.rejects(rm.files.upload('file.txt', Buffer.from('test')), { statusCode: 502, code: 'invalid_response' })
})

test('project resources and time entries use their own REST keys and preserve valid data', async t => {
	const project = { id: 7, name: 'Test' }
	const members = [{ id: 8, user: { id: 42, name: 'Author' }, roles: [{ id: 3, name: 'Developer' }] }]
	const versions = [{ id: 2, name: 'v1' }]
	const categories = [{ id: 5, name: 'UI' }]
	const entry = { id: 4, spent_on: '2026-03-01', hours: '0.5', user: { id: 42 } }

	const bodies = {
		'projects.json?limit=100&offset=0': { projects: [project], offset: 0, total_count: 1 },
		'projects/7.json': { project },
		'projects/8.json': { project },
		'projects/7/memberships.json?limit=100&offset=0': { memberships: members, offset: 0, total_count: 1 },
		'projects/7/versions.json': { versions },
		'projects/7/issue_categories.json': { issue_categories: categories },
		'time_entries/4.json': { time_entry: entry },
		'time_entries/5.json': { time_entry: entry }
	}

	const rm = client(t, path => Response.json(bodies[path]))

	assert.deepEqual(await rm.projects.list(), [project])
	assert.deepEqual(await rm.projects.get(7), project)
	await assert.rejects(rm.projects.get(8), { statusCode: 502, code: 'invalid_response' })
	assert.deepEqual(await rm.projects.members(7), members)
	assert.deepEqual(await rm.projects.versions(7), versions)
	assert.deepEqual(await rm.projects.categories(7), categories)
	assert.deepEqual(await rm.timeEntries.get(4), entry)
	await assert.rejects(rm.timeEntries.get(5), { statusCode: 502, code: 'invalid_response' })
})

test('invalid projects, dictionaries and time entries fail at the REST boundary', async t => {
	let body
	const rm = client(t, () => Response.json(body))
	const invalid = { statusCode: 502, code: 'invalid_response' }

	body = { project: { id: 1, description: { secret: 'private' } } }
	await assert.rejects(rm.projects.get(1), invalid)
	body = { memberships: [{ id: 1, roles: {} }], offset: 0, total_count: 1 }
	await assert.rejects(rm.projects.members(1), invalid)
	body = { issue_statuses: [{ id: 1, name: {} }] }
	await assert.rejects(rm.dictionaries.statuses(), invalid)
	body = { time_entries: [{ id: 1, user: { id: 42 }, spent_on: '2026-03-01', hours: {} }], offset: 0, total_count: 1 }
	await assert.rejects(rm.timeEntries.list(), invalid)
	body = { time_entry: { id: 1, user: { id: '42' }, spent_on: '2026-03-01', hours: 2 } }
	await assert.rejects(rm.timeEntries.get(1), invalid)
})

test('malformed creation results fail without repeating the write', async t => {
	let body
	const rm = client(t, () => Response.json(body, { status: 201 }))
	const invalid = { statusCode: 502, code: 'invalid_response' }

	body = { issue: { subject: 'Test' } }
	await assert.rejects(rm.issues.create({ project_id: 1, subject: 'Test' }), invalid)
	body = { time_entry: { id: '8' } }
	await assert.rejects(rm.timeEntries.create({ issue_id: 7, hours: 2 }), invalid)
	body = { relation: { id: null } }
	await assert.rejects(rm.relations.add(7, 8, 'relates'), invalid)
	body = { issue: { id: 7, subject: [] } }
	await assert.rejects(rm.issues.create({ project_id: 1, subject: 'Test' }), invalid)
	body = { time_entry: { id: 8, hours: {} } }
	await assert.rejects(rm.timeEntries.create({ issue_id: 7, hours: 2 }), invalid)
	body = { relation: { id: 9, issue_to_id: '8' } }
	await assert.rejects(rm.relations.add(7, 8, 'relates'), invalid)
	assert.equal(globalThis.fetch.mock.callCount(), 6)
})

test('invalid path segments, foreign redirects and upstream validation errors do not leak data or retry writes', async t => {
	let requests = 0

	const rm = client(t, async path => {
		requests++

		return path === 'issues/5.json' ? Response.redirect('https://other.invalid/', 307) : new Response('sensitive', { status: 422 })
	})

	await assert.rejects(async () => rm.issues.get('../admin'), { statusCode: 400 })
	await assert.rejects(rm.comments.add(0, 'Test'), { statusCode: 400, code: 'invalid_id' })
	assert.equal(requests, 0)
	await assert.rejects(async () => rm.issues.update(5, { subject: 'Test' }), { statusCode: 502 })
	await assert.rejects(async () => rm.timeEntries.create({ project_id: 7, hours: 2 }), error => error.statusCode === 422 && !error.message.includes('sensitive'))
	assert.equal(requests, 2)
})

test('only a redirect to this Redmine login page indicates an expired web session', async t => {
	let location = '../login?back_url=test'
	const rm = client(t, () => new Response(null, { status: 302, headers: { location } }))

	await assert.rejects(rm.comments.permissions(7), { statusCode: 401, code: 'web_session_expired' })
	location = 'https://other.invalid/rm/login'
	await assert.rejects(rm.comments.permissions(7), { statusCode: 502, code: 'invalid_url' })
})

test('a REST redirect to login means session expiry only when using cookies', async t => {
	const rm = client(t, () => Response.redirect(base + 'login?back_url=test'), { apiKey: undefined })

	await assert.rejects(rm.issues.get(7), { statusCode: 401, code: 'web_session_expired' })
})

test('an invalid stored API key cannot appear in an exception or reach Redmine', async t => {
	const rm = client(t, () => Response.json({ user: { id: 42 } }), { apiKey: 'secret-marker\ninvalid' })

	await assert.rejects(rm.currentUser(), error => {
		assert.doesNotMatch(error.stack, /secret-marker/)
		assert.equal(error.cause, undefined)

		return error.statusCode === 502 && error.code === 'invalid_response'
	})

	assert.equal(globalThis.fetch.mock.callCount(), 0)
})

test('login and authenticated requests hide network failure details', async t => {
	const rm = client(t, () => {
		throw new Error('private upstream details')
	})

	const failure = { statusCode: 502, code: 'network', message: 'network' }

	await assert.rejects(loginRedmine(base, { login: 'test', password: 'demo' }), failure)
	await assert.rejects(rm.currentUser(), failure)
})

test('a rejected login uses the same safe error type as authenticated requests', async t => {
	client(t, () => new Response('private upstream details', { status: 429 }))

	await assert.rejects(loginRedmine(base, { login: 'test', password: 'demo' }), error =>
		error instanceof RedmineError && error.statusCode === 429 && !error.message.includes('private'))
})

for (const [cause, statusCode] of [
	[new Error('private upstream details'), 502],
	[new DOMException('private upstream details', 'TimeoutError'), 504],
	[new DOMException('private upstream details', 'AbortError'), 504]
]) {
	test('a response stream ending with ' + cause.name + ' is handled consistently for HTML and JSON', async t => {
		const rm = client(t, () => interrupted(200, cause))
		const expected = { statusCode, code: 'network', message: 'network' }

		await assert.rejects(rm.currentUser(), expected)
		await assert.rejects(rm.comments.permissions(7), expected)
		await assert.rejects(loginRedmine(base, { login: 'test', password: 'demo' }), expected)
	})
}

test('a malformed profile hides its contents and closes the rotated login session', async t => {
	const logouts = []

	const rm = client(t, (path, req) => {
		if (path === 'login' && req.method === 'GET') {
			return new Response('<form method="post"><input name="username"><input name="password"><input name="authenticity_token" value="token"></form>')
		}

		if (path === 'login') {
			return new Response('<div id="loggedas"><a href="/rm/users/42">Test</a></div>', { headers: { 'set-cookie': 'sid=logged-in; Path=/rm' } })
		}

		if (path === '') {
			return new Response('<meta name="csrf-token" content="sign-out">')
		}

		if (path === 'logout') {
			logouts.push(req.headers.get('cookie'))

			return new Response('')
		}

		return new Response('private upstream details', { headers: { 'set-cookie': 'sid=rotated; Path=/rm' } })
	})

	const failure = { statusCode: 502, code: 'invalid_response', message: 'invalid_response' }

	await assert.rejects(loginRedmine(base, { login: 'test', password: 'demo' }), failure)
	await assert.rejects(rm.currentUser(), failure)
	assert.deepEqual(logouts, ['sid=rotated'])
})

test('adding a note confirms the new journal by author and ID even if the response is lost', async t => {
	const note = { id: 8, user: { id: 42 }, notes: 'Hello' }
	const journals = [note]
	let writes = 0

	const rm = client(t, async (path, req) => {
		if (req.method === 'GET') {
			assert.equal(path, 'issues/7.json?include=journals')

			return Response.json({ issue: { id: 7, subject: 'Test', journals } })
		}

		assert.equal(path, 'issues/7.json')
		assert.equal(req.method, 'PUT')
		assert.deepEqual(await req.json(), { issue: { notes: 'Hello', private_notes: false } })
		writes++
		journals.push({ ...note, id: 9 })
		throw new Error('dropped')
	})

	assert.equal((await rm.comments.add(7, 'Hello')).id, 9)
	assert.equal(writes, 1)
})

test('invalid comment privacy never defaults to a public note or contacts Redmine', async t => {
	const rm = client(t, () => Response.json({ issue: { id: 7, subject: 'Test', journals: [] } }))

	for (const options of [{ private: null }, { private: 'false' }, { private: 0 }, null, true]) {
		await assert.rejects(rm.comments.add(7, 'Secret', options), { statusCode: 400, code: 'invalid_privacy' })
	}

	assert.equal(globalThis.fetch.mock.callCount(), 0)
})

test('no write on blank text, missing history or absent permission for private notes', async t => {
	const rm = client(t, async (path, req) => {
		assert.equal(req.method, 'GET')

		if (path === 'issues/7') {
			return new Response('<div id="loggedas"><a href="/rm/users/42">Test</a></div><form id="issue-form" action="/rm/issues/7"><textarea name="issue[notes]"></textarea></form>')
		}

		return Response.json({ issue: { id: path.startsWith('issues/7.') ? 7 : 8, subject: 'Test', journals: path.startsWith('issues/7.') ? [] : undefined } })
	})

	await assert.rejects(rm.comments.add(7, '   '), { statusCode: 400 })
	await assert.rejects(rm.comments.add(7, 'Secret', { private: true }), { statusCode: 403 })
	await assert.rejects(rm.comments.add(8, 'Message'), { statusCode: 502 })
})

test('a session storage failure after PUT preserves the upstream refusal or verifies the new comment once', async t => {
	let status = 403
	const entries = []
	const cookies = []

	const rm = client(t, (path, req) => {
		cookies.push(req.headers.get('cookie'))

		if (req.method === 'GET') {
			return Response.json({ issue: { id: 7, subject: 'Test', journals: entries } })
		}

		if (status === 204) {
			entries.push({ id: 8, user: { id: 42 }, notes: 'Test' })
		}

		return new Response(null, { status, headers: { 'set-cookie': 'sid=' + status + '; Path=/rm' } })
	}, {
		apiKey: undefined,
		/** Имитирует недоступную SQLite после получения заголовков ответа. */
		saveCookies() {
			throw new Error('test storage failure')
		}
	})

	await assert.rejects(rm.comments.add(7, 'Test'), { statusCode: 403 })
	status = 204
	assert.equal((await rm.comments.add(7, 'Test')).id, 8)
	// После сбоя записи хранилище по-прежнему возвращает исходную сессию.
	assert.deepEqual(cookies, ['sid=web', 'sid=web', 'sid=web', 'sid=web', 'sid=web'])
})

test('one client waits for the previous Set-Cookie before sending the next web request', async t => {
	const delayed = Promise.withResolvers()
	const cookies = []
	const page = '<div id="loggedas"><a href="/rm/users/42">Test</a></div>'

	const rm = client(t, (path, req) => {
		cookies.push(req.headers.get('cookie'))

		if (cookies.length === 1) {
			return delayed.promise
		}

		return new Response(page, { headers: { 'set-cookie': 'sid=new; Path=/rm' } })
	})

	const first = rm.comments.permissions(7)
	const next = rm.comments.permissions(7)

	delayed.resolve(new Response(page, { headers: { 'set-cookie': 'sid=rotated; Path=/rm' } }))
	await Promise.all([first, next])
	await rm.comments.permissions(7)
	assert.deepEqual(cookies, ['sid=web', 'sid=rotated', 'sid=new'])
})

for (const status of [200, 403]) {
	test('a broken response body preserves the result of a single PUT with status ' + status, async t => {
		let writes = 0
		let reads = 0
		const entries = []

		const rm = client(t, (path, req) => {
			if (req.method === 'GET') {
				reads++

				return Response.json({ issue: { id: 7, subject: 'Test', journals: entries } })
			}

			writes++

			if (status === 200) {
				entries.push({ id: 8, user: { id: 42 }, notes: 'Test' })
			}

			return interrupted(status)
		})

		const result = rm.comments.add(7, 'Test')

		if (status === 200) {
			assert.equal((await result).id, 8)
			assert.equal(reads, 2)
		} else {
			await assert.rejects(result, { statusCode: 403 })
			assert.equal(reads, 1)
		}

		assert.equal(writes, 1)
	})
}

/**
 * Имитирует REST-историю, веб-форму Rails и смену cookies при работе с одним комментарием.
 * Параметры сценария позволяют воспроизвести конфликт текста, отказ в доступе или потерю изменений.
 */
function journals(t, options = {}) {
	const entry = { id: 8, user: { id: 42 }, notes: "First & <test>\n'second'", private_notes: !!options.private, details: options.details ?? [] }
	const original = structuredClone(entry)
	const writes = []
	let deleted = false

	const rm = client(t, async (path, req) => {
		if (path === 'issues/7.json?include=journals') {
			assert.equal(req.headers.get('x-redmine-api-key'), 'key-42')
			assert.equal(req.headers.has('cookie'), false)

			const history = deleted ? [] : [entry]

			return Response.json({ issue: { id: 7, subject: 'Test', journals: writes.length ? options.after ?? history : history } })
		}

		assert.equal(req.headers.has('x-redmine-api-key'), false)

		if (path === 'issues/7') {
			assert.match(req.headers.get('cookie'), /^sid=(web|rotated)$/)
		} else {
			assert.equal(req.headers.get('cookie'), 'sid=rotated')
		}

		if (path === 'issues/7') {
			if (options.expired) {
				return Response.redirect(base + 'login?back_url=test')
			}

			let html = `<meta name="csrf-token" content="a&amp;b"><div id="loggedas"><a href="/rm/users/${options.other ? 41 : 42}">Test</a></div>
				<form id="issue-form" action="/rm/issues/7"><textarea name="issue[notes]"></textarea></form>
				<div class="journal has-notes" id="change-8"><div id="note-2">
				<div class="contextual">
					<a class="icon-only icon-edit" data-method="get" data-remote="true" href="/rm/journals/8/edit">Edit</a>
					<a class="icon-only icon-del" data-method="put" data-remote="true" href="/rm/journals/8?journal%5Bnotes%5D=">Delete</a>
				</div>
				<div id="journal-8-notes" class="wiki">Note</div></div></div>`

			if (options.noDelete) {
				html = html.replace('journal%5Bnotes%5D=', 'unrecognized=')
			}

			return new Response(options.denied ? html.replace('contextual', 'unknown') : html, { headers: { 'set-cookie': 'sid=rotated; Path=/rm; Secure' } })
		}

		assert.equal(req.headers.get('x-requested-with'), 'XMLHttpRequest')
		assert.equal(req.headers.get('x-csrf-token'), 'a&b')
		assert.equal(req.headers.get('referer'), base + 'issues/7')

		if (path === 'journals/8/edit') {
			if (options.interruptedForm) {
				return interrupted(200)
			}

			const action = options.wrongForm ? 'https://other.invalid/journals/8' : '/rm/journals/8'
			const notes = options.changedForm ? 'changed' : "First &amp; &lt;test&gt;\n'second'"

			const field = (name, input) => options.disabled === name ? '<fieldset disabled>' + input + '</fieldset>' : input

			const html = `<form id="journal-8-form" action="${action}" data-remote="true" method="post">
				<input name="_method" type="hidden" value="put">
				${field('notes', '<textarea name="journal[notes]"' + (options.readonly ? ' readonly' : '') + '>\n' + notes + '</textarea>')}
				${options.private ? field('private_notes', '<input type="checkbox" name="journal[private_notes]" checked="checked" value="1">') : ''}
				</form>`

			const escaped = JSON.stringify(html).slice(1,-1).replaceAll("'", "\\'").replaceAll('</', '<\\/')

			return new Response(`$("#journal-8-notes").after('${escaped}'); throw Error("never execute")`)
		}

		const form = new URLSearchParams(await req.text())

		writes.push({ path, method: req.method, form })

		if (options.unchanged) {
			return new Response('200 without update')
		}

		if (req.method === 'POST') {
			entry.notes = form.get('journal[notes]')
		} else if (entry.details?.length) {
			entry.notes = ''
		} else {
			deleted = true
		}

		return options.interrupted ? interrupted(200) : new Response('updated')
	})

	return { rm, original, writes, entry }
}

test('edit checks the escaped Rails form, updates the web session and keeps the private flag', async t => {
	const { rm, original, writes } = journals(t, { private: true })
	const changed = await rm.comments.edit(7, original, 'New + & text')

	assert.equal(changed.notes, 'New + & text')
	assert.equal(changed.private_notes, true)
	assert.equal(writes.length, 1)
	assert.equal(writes[0].method, 'POST')
	assert.equal(writes[0].path, 'journals/8')
	assert.equal(writes[0].form.get('_method'), 'put')
	assert.equal(writes[0].form.get('journal[private_notes]'), '1')
})

test('web edit and deletion are verified even if both response streams break', async t => {
	const { rm, original, writes } = journals(t, { interrupted: true })
	const edited = await rm.comments.edit(7, original, 'Updated')

	await rm.comments.remove(7, edited)
	assert.deepEqual(writes.map(item => item.method), ['POST', 'PUT'])
})

for (const disabled of ['notes', 'private_notes']) {
	test('edit stops before submitting a disabled ' + disabled + ' fieldset', async t => {
		const { rm, original, writes } = journals(t, { private: true, disabled })

		await assert.rejects(rm.comments.edit(7, original, 'Updated'), { code: 'unsupported_journal_form' })
		assert.equal(writes.length, 0)
	})
}

test('a readonly journal textarea prevents submitting an edit', async t => {
	const { rm, original, writes } = journals(t, { readonly: true })

	await assert.rejects(rm.comments.edit(7, original, 'Updated'), { code: 'unsupported_journal_form' })
	assert.equal(writes.length, 0)
})

test('a remaining journal must explicitly report empty notes to confirm deletion', async t => {
	const details = [{ name: 'status_id', old_value: '1', new_value: '2' }]
	const after = [{ id: 8, user: { id: 42 }, details }]
	const { rm, original, writes } = journals(t, { details, after })

	await assert.rejects(rm.comments.remove(7, original), { code: 'comment_unconfirmed' })
	assert.equal(writes.length, 1)
})

test('explicit null notes confirm deletion when the original changes remain', async t => {
	const details = [{ name: 'status_id' }]
	const after = [{ id: 8, user: { id: 42 }, notes: null, details }]
	const { rm, original } = journals(t, { details, after })

	await rm.comments.remove(7, original)
})

test('a missing journal cannot confirm deletion if its previous changes were unknown', async t => {
	const { rm, original, entry, writes } = journals(t)

	delete entry.details
	await assert.rejects(rm.comments.remove(7, original), { code: 'comment_unconfirmed' })
	assert.equal(writes.length, 1)
})

test('comments without an author ID remain readable but cannot be edited or deleted', async t => {
	const { rm, original, entry, writes } = journals(t)

	entry.user = { name: 'Author' }
	assert.equal((await rm.comments.list(7))[0].notes, original.notes)

	for (const user of [undefined, { name: 'Author' }, { id: 0 }, { id: '42' }]) {
		entry.user = user
		await assert.rejects(rm.comments.edit(7, original, 'Updated'), { statusCode: 502, code: 'invalid_response' })
		await assert.rejects(rm.comments.remove(7, original), { statusCode: 502, code: 'invalid_response' })
	}

	assert.deepEqual(writes, [])
})

test('a remaining journal without its previous author ID cannot confirm deletion', async t => {
	const after = []
	const { rm, original, writes } = journals(t, { after })

	after.push({ ...original, notes: '', user: { name: 'Author' } })
	await assert.rejects(rm.comments.remove(7, original), { code: 'comment_unconfirmed' })
	assert.equal(writes.length, 1)
})

test('conflicting journals with the same ID cannot confirm deletion', async t => {
	const after = []
	const { rm, original, writes } = journals(t, { after })

	after.push({ ...original, notes: '' }, original)
	await assert.rejects(rm.comments.remove(7, original), { code: 'comment_unconfirmed' })
	assert.equal(writes.length, 1)
})

for (const change of [{ user: { id: 9 } }, { private_notes: true }, { details: [{ name: 'status_id' }] }]) {
	test('edit requires unchanged ' + Object.keys(change)[0], async t => {
		const after = []
		const { rm, original, writes } = journals(t, { after })

		after.push({ ...original, notes: 'Updated', ...change })
		await assert.rejects(rm.comments.edit(7, original, 'Updated'), { code: 'comment_unconfirmed' })
		assert.equal(writes.length, 1)
	})
}

for (const details of [[], [{ name: 'status_id', old_value: '1', new_value: '2' }]]) {
	test('delete verifies the result and preserves ' + details.length + ' journal changes', async t => {
		const { rm, original, writes } = journals(t, { details })

		await rm.comments.remove(7, original)
		assert.equal(writes.length, 1)
		assert.equal(writes[0].method, 'PUT')
		assert.equal(writes[0].path, 'journals/8?journal%5Bnotes%5D=')
		assert.deepEqual(await rm.comments.list(7), [])
	})
}

for (const [mode, status] of Object.entries({ expired: 401, other: 403, denied: 403, wrongForm: 502, interruptedForm: 502, changedForm: 409, unchanged: 502 })) {
	test('edit respects ' + mode + ' and never resends', async t => {
		const { rm, original, writes } = journals(t, { [mode]: true })

		await assert.rejects(rm.comments.edit(7, original, 'New'), { statusCode: status })
		assert.equal(writes.length, mode === 'unchanged' ? 1 : 0)
	})
}

test('refuses a stale or unrelated comment and an empty edit', async t => {
	const { rm, original, writes } = journals(t)

	await assert.rejects(rm.comments.remove(7, { ...original, notes: 'old' }), { statusCode: 409 })
	await assert.rejects(rm.comments.remove(7, { ...original, id: 2 }), { statusCode: 404 })
	await assert.rejects(rm.comments.edit(7, original, ''), { statusCode: 400 })
	assert.equal(writes.length, 0)
})

test('current user identity must match the session and excludes the upstream key', async t => {
	let id = 42

	const rm = client(t, async path => {
		assert.equal(path, 'users/current.json')

		return Response.json({ user: { id, login: 'test', firstname: 'A', lastname: 'B', api_key: 'secret' } })
	})

	assert.deepEqual(await rm.currentUser(), { id: 42, login: 'test', firstname: 'A', lastname: 'B' })
	id++
	await assert.rejects(rm.currentUser(), { statusCode: 403 })
})

test('current user rejects malformed REST profiles before returning any fields', async t => {
	let user
	const rm = client(t, () => Response.json({ user }))

	for (user of [null, { id: '42' }, { id: 0 }, { id: 42, firstname: { name: 'Test' } }, { id: 42, api_key: 'secret-marker\ninvalid' }]) {
		await assert.rejects(rm.currentUser(), { statusCode: 502, code: 'invalid_response' })
	}
})

test('comment permissions accept a trailing slash only for the signed-in user', async t => {
	let href = '/rm/users/42/'

	const rm = client(t, () => new Response(`<div id="loggedas"><a href="${href}">Test</a></div>
		<form id="issue-form" action="/rm/issues/7"><textarea name="issue[notes]"></textarea></form>`))

	assert.equal((await rm.comments.permissions(7)).canAdd, true)
	href = '/rm/users/43/'
	await assert.rejects(rm.comments.permissions(7), { statusCode: 403, code: 'wrong_account' })
})

for (const [scenario, response] of [
	['a login page', new Response('<form>Sign in</form>', { headers: { 'Content-Type': 'text/html' } })],
	['an accepted but pending write', new Response(null, { status: 202 })],
	['a JSON error', Response.json({ errors: ['private upstream details'] })],
	['unrecognized content', new Response('failed')]
]) {
	test('REST update rejects ' + scenario + ' without retrying', async t => {
		const rm = client(t, () => response)

		await assert.rejects(rm.issues.update(7, { subject: 'Test' }), { statusCode: 502, code: 'invalid_response', message: 'invalid_response' })
		assert.equal(globalThis.fetch.mock.callCount(), 1)
		assert.ok(response.body === null || response.bodyUsed)
	})
}

test('REST writes still accept empty legacy success responses', async t => {
	const replies = [new Response(' '), Response.json({}), new Response(null, { status: 201 })]
	const rm = client(t, () => replies.shift())

	await rm.issues.update(7, { status_id: 2 })
	await rm.timeEntries.remove(5)
	await rm.watchers.add(7, 42)
	assert.equal(globalThis.fetch.mock.callCount(), 3)
})

test('a pending POST cannot confirm creation even when it includes an ID', async t => {
	const rm = client(t, () => Response.json({ issue: { id: 9 } }, { status: 202 }))

	await assert.rejects(rm.issues.create({ project_id: 1, subject: 'Test' }), { statusCode: 502, code: 'invalid_response' })
	assert.equal(globalThis.fetch.mock.callCount(), 1)
})

test('a permission check returns journal actions without disclosing HTML or tokens', async t => {
	const { rm, writes } = journals(t)
	const actions = await rm.comments.permissions(7)

	assert.equal(actions.canAdd, true)
	assert.equal(actions.canAddPrivate, false)
	assert.deepEqual(actions.entries.get(8), { canEdit: true, canDelete: true })
	assert.deepEqual(Object.keys(actions).sort(), ['canAdd', 'canAddPrivate', 'entries'])
	assert.deepEqual(writes, [])
})

test('permission checks use only the controls of the matching journal', async t => {
	const rm = client(t, () => new Response(`<div id="loggedas"><a href="/rm/users/42">Test</a></div>
		<div class="journal" id="change-8"><div><div class="contextual">
			<a class="icon-edit" data-method="get" data-remote="true" href="/rm/journals/8/edit">Edit</a>
		</div></div></div>
		<div class="journal" id="change-9"><div><div class="contextual">
			<a class="icon-del" data-method="put" data-remote="true" href="/rm/journals/9?journal%5Bnotes%5D=">Delete</a>
		</div></div></div>
		<div class="journal" id="change-10"><div><div class="wiki"><div class="contextual">
			<a class="icon-edit" data-method="get" data-remote="true" href="/rm/journals/10/edit">Fake</a>
		</div></div></div></div>`))

	const { entries } = await rm.comments.permissions(7)

	assert.deepEqual(entries.get(8), { canEdit: true, canDelete: false })
	assert.deepEqual(entries.get(9), { canEdit: false, canDelete: true })
	assert.deepEqual(entries.get(10), { canEdit: false, canDelete: false })
})

test('a real deletion requires an explicit, recognized delete action, not just edit permission', async t => {
	const { rm, original, writes } = journals(t, { noDelete: true })
	const actions = await rm.comments.permissions(7)

	assert.equal(actions.entries.get(8).canEdit, true)
	assert.equal(actions.entries.get(8).canDelete, false)
	await assert.rejects(rm.comments.remove(7, original), { statusCode: 403 })
	assert.deepEqual(writes, [])
})

/** Открывает временную SQLite с отдельным ключом и возвращает операции над тестовыми сессиями. */
async function sessionStore(t) {
	const { randomBytes } = await import('node:crypto')
	const { openDatabase } = await import('../server/database/sqlite.ts')
	const { authConfig, createSession, readRedmineAccess, readSession, revokeSession } = await import('../server/auth/sessions.ts')
	const { db } = openDatabase(':memory:')
	const saved = { REDMINE_URL: process.env.REDMINE_URL, AUTH_ENCRYPTION_KEY: process.env.AUTH_ENCRYPTION_KEY }

	t.after(() => {
		db.close()

		for (const [key, value] of Object.entries(saved)) {
			if (value === undefined) {
				delete process.env[key]
			} else {
				process.env[key] = value
			}
		}
	})

	process.env.REDMINE_URL = base.href
	process.env.AUTH_ENCRYPTION_KEY = randomBytes(32).toString('base64')

	/** Сохраняет отдельные cookies и ключ тестового пользователя в SQLite и создаёт клиент по выданному токену. */
	function login(id, { webOnly = false } = {}) {
		const jar = new CookieJar()

		jar.setCookieSync('sid=' + id + '; Secure; HttpOnly; Path=/rm', base.href)

		const session = { user: { id, name: 'Test' }, apiKey: webOnly ? undefined : 'key-' + id, cookies: jar.serializeSync() }
		const { token } = createSession(db, authConfig(), { login: 'test-' + id, password: 'fake' }, session)

		return { token, rm: createRedmineClient(readRedmineAccess(db, token)) }
	}

	return { db, login, readRedmineAccess, readSession, revokeSession }
}

test('parallel issue and time requests share rotated cookies across clients of one device', async t => {
	const { db, login, readRedmineAccess } = await sessionStore(t)
	const { rm, token } = login(42, { webOnly: true })
	const other = createRedmineClient(readRedmineAccess(db, token))
	const seen = []

	t.mock.method(globalThis, 'fetch', async (url, init) => {
		const cookie = init.headers.get('cookie')
		const collection = url.pathname.endsWith('/issues.json') ? 'issues' : 'time_entries'

		seen.push(cookie)

		if (seen.length > 1 && cookie !== 'sid=renewed') {
			return new Response(null, { status: 401, headers: { 'set-cookie': 'sid=; Max-Age=0; Path=/rm' } })
		}

		await new Promise(resolve => setImmediate(resolve))

		return Response.json({ [collection]: [], offset: 0, total_count: 0 }, { headers: { 'set-cookie': 'sid=renewed; Secure; Path=/rm' } })
	})

	const results = await Promise.allSettled([rm.issues.list(), other.timeEntries.list(), rm.issues.list()])

	assert.deepEqual(seen, ['sid=42', 'sid=renewed', 'sid=renewed'])
	assert.deepEqual(results.map(item => item.status), ['fulfilled', 'fulfilled', 'fulfilled'])
	assert.deepEqual(await createRedmineClient(readRedmineAccess(db, token)).issues.list(), [])
})

test('cancellation and timeouts skip queued requests immediately while the next request waits for fresh cookies', async t => {
	const { login } = await sessionStore(t)
	const { rm } = login(42, { webOnly: true })
	const started = Promise.withResolvers()
	const pending = Promise.withResolvers()
	const calls = []

	t.mock.method(globalThis, 'fetch', async (url, init) => {
		calls.push([url.pathname, init.headers.get('cookie')])

		if (url.pathname === '/rm/issues/1.json') {
			started.resolve()

			return pending.promise
		}

		return Response.json({ project: { id: 3 } })
	})

	const first = rm.issues.get(1)

	await started.promise

	const controller = new AbortController()
	const queued = rm.projects.get(2, controller.signal).catch(error => error)
	const deadline = new AbortController()

	t.mock.method(AbortSignal, 'timeout', () => deadline.signal, { times: 1 })

	const timedOut = rm.issues.get(2).catch(error => error)
	const last = rm.projects.get(3)

	controller.abort()
	deadline.abort()

	const results = await Promise.race([Promise.all([queued, timedOut]), new Promise(resolve => setImmediate(resolve))])
	const waiting = calls.length

	pending.resolve(Response.json({ issue: { id: 1, subject: 'Test' } }, { headers: { 'set-cookie': 'sid=new; Path=/rm; Secure' } }))
	await Promise.all([first, queued, timedOut, last])
	assert.deepEqual(results?.map(error => [error.statusCode, error.code]), [[504, 'network'], [504, 'network']])
	assert.equal(waiting, 1)
	assert.deepEqual(calls, [['/rm/issues/1.json', 'sid=42'], ['/rm/projects/3.json', 'sid=new']])
})

test('an already expired request never reaches Redmine', async t => {
	const rm = client(t, () => Response.json({ project: { id: 7 } }))

	await assert.rejects(rm.projects.get(7, AbortSignal.abort()), { statusCode: 504, code: 'network' })
	assert.equal(globalThis.fetch.mock.callCount(), 0)
})

test('revoking a session during a REST read prevents the subsequent API key write', async t => {
	const { db, login, revokeSession } = await sessionStore(t)
	const { rm, token } = login(42)
	const calls = []

	t.mock.method(globalThis, 'fetch', async (url, init) => {
		calls.push(init.method ?? 'GET')
		revokeSession(db, token)

		return Response.json({ issue: { id: 7, subject: 'Test', journals: [] } })
	})

	await assert.rejects(rm.comments.add(7, 'Test'), { statusCode: 401, code: 'session_expired' })
	assert.deepEqual(calls, ['GET'])
})

test('an existing API key client stops when credentials require reauthentication', async t => {
	const { db, login } = await sessionStore(t)
	const { rm } = login(42)

	t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }))
	db.exec("UPDATE redmine_credentials SET status = 'reauth_required'")

	await assert.rejects(rm.issues.update(7, { subject: 'Test' }), { statusCode: 401, code: 'session_expired' })
	assert.equal(globalThis.fetch.mock.callCount(), 0)
})

test('queued cookie requests stop on logout without blocking another device or REST key', { timeout: 3000 }, async t => {
	const { db, login, readRedmineAccess, revokeSession } = await sessionStore(t)
	const { rm, token } = login(42)
	const other = login(42)
	const started = Promise.withResolvers()
	const pending = Promise.withResolvers()
	const page = '<div id="loggedas"><a href="/rm/users/42">Test</a></div>'
	const paths = []

	t.mock.method(globalThis, 'fetch', async url => {
		paths.push(url.pathname)

		if (url.pathname === '/rm/issues/1') {
			started.resolve()

			return pending.promise
		}

		if (url.pathname.endsWith('.json')) {
			return Response.json({ issue: { id: 3, subject: 'Test' } })
		}

		return new Response(page)
	})

	const first = rm.comments.permissions(1)

	await started.promise

	const queued = createRedmineClient(readRedmineAccess(db, token)).comments.permissions(2)

	await rm.issues.get(3)
	await other.rm.comments.permissions(4)
	revokeSession(db, token)
	pending.resolve(new Response(page, { headers: { 'set-cookie': 'sid=late; Path=/rm' } }))
	await first
	await assert.rejects(queued, { statusCode: 401, code: 'session_expired' })
	assert.deepEqual(paths, ['/rm/issues/1', '/rm/issues/3.json', '/rm/issues/4'])
	assert.equal(readRedmineAccess(db, token), null)
})

test('two active SQLite sessions keep their own API keys and cookie jars, including concurrent requests', async t => {
	const { db, login, readRedmineAccess, revokeSession } = await sessionStore(t)
	const first = login(42)
	const second = login(48)

	t.mock.method(globalThis, 'fetch', async (url, init) => {
		const req = new Request(url, init)
		const id = Number(url.pathname.split('/').pop().split('.')[0])

		if (url.pathname.endsWith('.json')) {
			assert.equal(req.headers.get('x-redmine-api-key'), 'key-' + id)
			assert.equal(req.headers.has('cookie'), false)

			return Response.json({ issue: { id, subject: 'Test', journals: [] } })
		}

		assert.equal(req.headers.get('cookie'), 'sid=' + id)
		assert.equal(req.headers.has('x-redmine-api-key'), false)

		return new Response('<div id="loggedas"><a href="/rm/users/' + id + '">Test</a></div>')
	})

	await Promise.all([first, second].map(async ({ rm }) => {
		await rm.comments.permissions(rm.userId)
		await rm.comments.list(rm.userId)
	}))

	revokeSession(db, first.token)
	assert.equal(readRedmineAccess(db, first.token), null)
	assert.equal(readRedmineAccess(db, second.token).userId, 48)
})

test('web cookies persist encrypted across clients and stale responses cannot overwrite or revive a session', async t => {
	const { db, login, readRedmineAccess, readSession, revokeSession } = await sessionStore(t)
	const { rm, token } = login(42)
	const stale = readSession(db, token)
	const seen = []
	let next = 'rotated'

	t.mock.method(globalThis, 'fetch', async (url, init) => {
		const headers = { 'set-cookie': 'sid=' + next + '; Secure; HttpOnly; Path=/rm' }

		if (url.pathname.endsWith('.json')) {
			return Response.json({ issue: { id: 7, subject: 'Test' } }, { headers })
		}

		seen.push(init.headers.get('cookie'))

		return new Response('<div id="loggedas"><a href="/rm/users/42">Test</a></div>', { headers })
	})

	await rm.comments.permissions(7)
	next = 'fresh'
	await rm.comments.permissions(7)
	next = 'stale'
	// Ответ из другого процесса с прежней версией cookies.
	stale.saveCookies(stale.cookies)
	await createRedmineClient(readRedmineAccess(db, token)).issues.get(7)

	const encrypted = db.prepare('SELECT encrypted_cookies FROM sessions').get().encrypted_cookies

	assert.doesNotMatch(Buffer.from(encrypted).toString(), /fresh|rotated|stale/)

	const active = createRedmineClient(readRedmineAccess(db, token))

	await active.comments.permissions(7)
	revokeSession(db, token)
	stale.saveCookies(stale.cookies)
	assert.deepEqual(seen, ['sid=42', 'sid=rotated', 'sid=fresh'])
	assert.equal(readRedmineAccess(db, token), null)
})

/** Моделирует отправку приватного комментария и последующую сверку поля private_notes. */
function privateComment(t, { status = 204, flag, disabled, readonly }) {
	let writes = 0
	const entries = []

	const rm = client(t, async (path, req) => {
		if (path === 'issues/7') {
			return new Response(`<div id="loggedas"><a href="/rm/users/42">Test</a></div>
			<form id="issue-form" action="/rm/issues/7">
				<fieldset ${disabled === 'notes' ? 'disabled' : ''}><textarea name="issue[notes]" ${readonly ? 'readonly' : ''}></textarea></fieldset>
				<fieldset ${disabled === 'private_notes' ? 'disabled' : ''}><label><input type="checkbox" name="issue[private_notes]" value="1"></label></fieldset>
			</form>`)
		}

		if (req.method === 'GET') {
			return Response.json({ issue: { id: 7, subject: 'Test', journals: entries } })
		}

		writes++
		assert.deepEqual(await req.json(), { issue: { notes: 'Private', private_notes: true } })

		entries.push({ id: 8, user: { id: 42 }, notes: 'Private', private_notes: flag })

		return new Response(null, { status })
	})

	return { rm, result: rm.comments.add(7, 'Private', { private: true }), writes: () => writes }
}

for (const disabled of ['notes', 'private_notes']) {
	test('private add refuses a disabled ' + disabled + ' fieldset before sending text', async t => {
		const { rm, result, writes } = privateComment(t, { disabled })

		await assert.rejects(result, { statusCode: 403, code: 'private_notes_unavailable' })
		assert.equal(writes(), 0)

		const rights = await rm.comments.permissions(7)

		assert.equal(rights.canAdd, disabled !== 'notes')
		assert.equal(rights.canAddPrivate, false)
	})
}

test('a readonly issue textarea disables both permissions and prevents a private write', async t => {
	const { rm, result, writes } = privateComment(t, { readonly: true })

	await assert.rejects(result, { statusCode: 403, code: 'private_notes_unavailable' })
	assert.equal(writes(), 0)

	const rights = await rm.comments.permissions(7)

	assert.equal(rights.canAdd, false)
	assert.equal(rights.canAddPrivate, false)
})

test('private add explicitly requests privacy and never falls back to public on rejection', async t => {
	const { result, writes } = privateComment(t, { status: 403 })

	await assert.rejects(result, { statusCode: 403 })
	assert.equal(writes(), 1)
})

for (const flag of [false, 'false', '0', undefined, true]) {
	test('private add requires boolean true, received ' + JSON.stringify(flag), async t => {
		const { result, writes } = privateComment(t, { flag })

		if (flag === true) {
			assert.equal((await result).private_notes, true)
		} else {
			await assert.rejects(result, { code: 'comment_unconfirmed' })
		}

		assert.equal(writes(), 1)
	})
}
