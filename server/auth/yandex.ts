import { randomBytes } from 'node:crypto'
import { isLocalHttp, tokenHash } from './sessions'

export const yandexEnabled = () => !!(process.env.YANDEX_CLIENT_ID && process.env.YANDEX_CLIENT_SECRET)

export function startAuthorization(origin: URL) {
	const redirect = origin.origin + '/api/auth/yandex/callback'
	const registered = process.env.YANDEX_REDIRECT_URI

	if (!yandexEnabled() || (registered ? redirect !== registered : !isLocalHttp(origin))) {
		throw createError({ statusCode: 503 })
	}

	const state = randomBytes(32).toString('base64url')
	const verifier = randomBytes(32).toString('base64url')

	const query = new URLSearchParams({
		response_type: 'code',
		client_id: process.env.YANDEX_CLIENT_ID!,
		redirect_uri: redirect,
		scope: 'login:info',
		force_confirm: 'yes',
		state,
		code_challenge: tokenHash(verifier).toString('base64url'),
		code_challenge_method: 'S256'
	})

	return { url: 'https://oauth.yandex.ru/authorize?' + query, state, verifier }
}

// Код и токен нужны только для этой пары запросов. Ошибки провайдера не пересылаем клиенту.
export async function yandexProfile(code: string, verifier: string) {
	const auth = Buffer.from(process.env.YANDEX_CLIENT_ID + ':' + process.env.YANDEX_CLIENT_SECRET).toString('base64')
	const signal = AbortSignal.timeout(10000)

	const response = await fetch('https://oauth.yandex.ru/token', {
		method: 'POST',
		headers: { Authorization: 'Basic ' + auth },
		body: new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: verifier }),
		redirect: 'error',
		signal
	})

	if (!response.ok) {
		throw new Error('Yandex token exchange failed')
	}

	const { access_token: token } = await response.json()

	if (!token || typeof token !== 'string') {
		throw new Error('Missing Yandex token')
	}

	const profile = await fetch('https://login.yandex.ru/info?format=json', {
		headers: { Authorization: 'OAuth ' + token },
		redirect: 'error',
		signal
	})

	if (!profile.ok) {
		throw new Error('Yandex profile request failed')
	}

	const { id, client_id: clientId, login } = await profile.json()

	if (clientId !== process.env.YANDEX_CLIENT_ID || typeof id !== 'string' || !id.trim()) {
		throw new Error('Invalid Yandex profile')
	}

	return { yandexId: id, login: typeof login === 'string' ? login : '' }
}
