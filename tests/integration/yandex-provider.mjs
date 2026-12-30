import { createHash } from 'node:crypto'

// Подменяем только запросы к Яндексу в отдельном процессе тестового сервера.
const original = globalThis.fetch

globalThis.fetch = async (input, options) => {
	const url = String(input)

	if (url === 'https://oauth.yandex.ru/token') {
		const fields = new URLSearchParams(options.body)
		const [id, challenge] = fields.get('code').split('.')
		const auth = new Headers(options.headers).get('authorization')

		if (options.method !== 'POST' || fields.get('grant_type') !== 'authorization_code'
			|| auth !== 'Basic ' + Buffer.from('test-app:test-secret').toString('base64')
			|| createHash('sha256').update(fields.get('code_verifier')).digest('base64url') !== challenge) {
			return Response.json({ error: 'invalid_grant' }, { status: 400 })
		}

		return Response.json({ access_token: 'fixture-token-' + id })
	}

	if (url === 'https://login.yandex.ru/info?format=json') {
		const id = new Headers(options.headers).get('authorization')?.match(/^OAuth fixture-token-(\d+)$/)?.[1]

		if (!id) {
			return new Response(null, { status: 401 })
		}

		return Response.json({ client_id: id === '999' ? 'other-app' : 'test-app', login: 'test-user', id })
	}

	if (url.includes('yandex.ru')) {
		throw new Error('Unexpected Yandex endpoint')
	}

	return original(input, options)
}
