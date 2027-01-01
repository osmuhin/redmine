import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { startFixture } from './redmine.mjs'

test('Redmine issue detail through Nuxt', { timeout: 30000 }, async t => {
	const { url, requests, download } = await startFixture(t)

	/** Получает cookie через API входа для сравнения прав разных пользователей на одну задачу. */
	async function signIn(login) {
		const response = await fetch(url + '/api/auth/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', origin: url },
			body: JSON.stringify({ login, password: ' pass+& ' })
		})

		assert.equal(response.status, 200)

		return response.headers.get('set-cookie').split(';')[0]
	}

	/** Запрашивает карточку или вложение с заданной cookie и оставляет перенаправления видимыми для теста. */
	function get(path, cookie = '') {
		return fetch(url + '/api/issues/' + path, { headers: { cookie }, redirect: 'manual' })
	}

	const cookie = await signIn('first')

	await t.test('rejects guests and invalid IDs before sending anything upstream', async () => {
		assert.equal((await get('1842')).status, 401)

		for (const id of ['0', '01', '1e2', '1.0', 'oops', '9007199254740992']) {
			assert.equal((await get(id, cookie)).status, 400)
			assert.equal((await get('1842/attachments/' + id, cookie)).status, 400)
		}

		assert.equal(requests.length, 0)
	})

	await t.test('the Nuxt task route accepts canonical numbers and rejects invalid IDs', async () => {
		assert.equal((await fetch(url + '/tasks/1842')).status, 200)

		for (const id of ['01', '0', '1e2', '9007199254740992']) {
			assert.equal((await fetch(url + '/tasks/' + id)).status, 404)
		}
	})

	await t.test('reads the actual 1842 and only returns display fields', async () => {
		const response = await get('1842?key=ignored&include=ignored', cookie)

		assert.equal(response.status, 200)
		assert.match(response.headers.get('cache-control'), /no-store/)

		const issue = await response.json()

		assert.equal(issue.id, 1842)
		assert.equal(issue.title, 'Actual secondary issue')
		assert.equal(issue.projectDescription, 'Live project')
		assert.equal(issue.assignee, 'Developer')
		assert.deepEqual(issue.watchers, ['Tester'])
		assert.equal(issue.progress, 65)
		assert.equal(issue.spentHours, 1.25)
		assert.equal(issue.estimatedHours, 0)
		assert.deepEqual(issue.customFields, [{ name: 'Platform', value: 'A, B' }])
		assert.equal(issue.attachments[0].name, 'fixture.txt')
		assert.deepEqual(issue.journals[0].changes[1], { label: 'Platform', from: '—', to: 'B' })
		assert.deepEqual(issue.journals[0].changes[2], { field: 'assigned_to_id', label: 'Назначена', from: '#99', to: 'Developer' })
		assert.equal(issue.journals[1].notes, 'A real note')
		assert.equal(issue.journals[1].private, true)
		assert.equal(issue.journals[1].changes[0].field, 'status_id')
		assert.equal(issue.journals[1].changes[0].from, 'Новая')
		assert.equal(issue.journals[1].changes[0].to, 'В работе')
		assert.equal(issue.children[0].title, 'Child issue')
		assert.equal(issue.related[0].title, 'Linked issue')
		assert.equal(issue.related[0].relation, 'Блокируется задачей')
		assert.doesNotMatch(JSON.stringify(issue), /hidden-field|api_key|content_url|private-test-key|_redmine_session/)
		assert.equal(requests[0].as, 'first')
		assert.deepEqual(requests[0].params.include.split(',').sort(), ['attachments', 'children', 'journals', 'relations', 'watchers'])
		assert.equal(requests[0].params.key, undefined)
	})

	await t.test('does not leak a previous card or upstream error body on missing access', async () => {
		const denied = await signIn('another')

		for (const [id, token, status] of [['1842', denied, 403], ['404', cookie, 404], ['500', cookie, 502], ['501', cookie, 502], ['503', cookie, 502], ['504', cookie, 502]]) {
			const res = await get(id, token)

			assert.equal(res.status, status)
			assert.doesNotMatch(await res.text(), /hidden-field|Actual secondary issue/)
		}

		const minimal = await (await get('123', cookie)).json()

		assert.equal(minimal.title, 'Child issue')
		assert.equal(minimal.spentHours, null)
		assert.deepEqual(minimal.journals, [])
		assert.deepEqual(minimal.related, [])
	})

	await t.test('only streams attachments from the requested visible task as a download', async () => {
		assert.equal((await get('1842/attachments/5')).status, 401)
		assert.equal((await get('1842/attachments/5', await signIn('another'))).status, 403)
		assert.equal((await get('123/attachments/5', cookie)).status, 404)
		assert.equal((await get('1842/attachments/6', cookie)).status, 404)
		assert.equal((await get('502/attachments/5', cookie)).status, 502)

		const response = await get('1842/attachments/5', cookie)

		assert.equal(response.status, 200)
		assert.match(response.headers.get('content-disposition'), /^attachment;.*fixture.txt/)
		assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
		assert.equal(await response.text(), 'test document')
	})

	for (const [status, headers] of [
		[206, {}],
		[200, { 'Content-Range': 'bytes 0-3/13' }],
		[200, { 'Content-Length': '4' }]
	]) {
		await t.test('rejects a partial attachment before serving it for ' + status + ' ' + JSON.stringify(headers), async t => {
			t.mock.method(download, 'send', upstream => upstream.writeHead(status, headers).end('test'))

			const response = await get('1842/attachments/5', cookie)

			assert.equal(response.status, 502)
			assert.equal(response.headers.has('content-disposition'), false)
		})
	}

	await t.test('a chunked download fails when Redmine stops short of the attachment size', async t => {
		const started = Promise.withResolvers()

		t.mock.method(download, 'send', upstream => {
			upstream.write('test')
			started.resolve(upstream)
		})

		const response = await get('1842/attachments/5', cookie)
		const upstream = await started.promise

		upstream.end()
		assert.equal(response.status, 200)
		await assert.rejects(response.arrayBuffer())
	})

	for (const phase of ['before headers', 'during streaming']) {
		await t.test('client disconnect cancels the upstream attachment ' + phase, async t => {
			const started = Promise.withResolvers()
			const controller = new AbortController()

			t.mock.method(download, 'send', started.resolve)

			const request = fetch(url + '/api/issues/1842/attachments/5', { headers: { cookie }, signal: controller.signal })
			const upstream = await started.promise

			t.after(() => upstream.destroy())

			if (phase === 'during streaming') {
				upstream.write('partial file')

				assert.equal((await request).status, 200)
			}

			const closed = once(upstream, 'close', { signal: AbortSignal.timeout(2000) })

			controller.abort()

			if (phase === 'before headers') {
				await assert.rejects(request, { name: 'AbortError' })
			}

			await closed
		})
	}

	await t.test('malformed upstream fields fail safely for both the card and the download', async () => {
		for (const path of ['505', '506', '505/attachments/5']) {
			const response = await get(path, cookie)

			assert.equal(response.status, 502, path)
			assert.doesNotMatch(await response.text(), /hidden-field|TypeError/)
		}
	})
})
