import type { H3Event } from 'h3'
import { isLocalHttp } from './sessions'
import type { Credentials } from './redmine'

export const sessionCookie = 'redmine_wrapper'

export function requireAuthPost(event: H3Event) {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const origin = getRequestHeader(event, 'origin')
	const site = getRequestHeader(event, 'sec-fetch-site')

	if (!origin || !URL.canParse(origin) || (site && site !== 'same-origin')) throw createError({ statusCode: 403 })

	const url = new URL(origin)

	if (url.host !== getRequestHost(event) || (url.protocol !== 'https:' && !isLocalHttp(url))) throw createError({ statusCode: 403 })
	if (getRequestHeader(event, 'content-type')?.split(';')[0]?.trim() !== 'application/json') throw createError({ statusCode: 415 })

	return { path: '/', httpOnly: true, secure: !isLocalHttp(url), sameSite: 'lax' as const }
}

export async function readCredentials(event: H3Event): Promise<Credentials> {
	const length = Number(getRequestHeader(event, 'content-length'))

	if (!Number.isSafeInteger(length) || length < 1) throw createError({ statusCode: 400 })
	if (length > 16384) throw createError({ statusCode: 413 })

	const body = await readBody<Partial<Credentials>>(event, { strict: true })

	if (typeof body?.login !== 'string' || typeof body.password !== 'string') throw createError({ statusCode: 400 })

	const login = body.login.trim()
	const password = body.password

	if (!login || login.length > 255 || !password || password.length > 4096) throw createError({ statusCode: 400 })

	return { login, password }
}

// Лимит на процесс. Не доверяем произвольному X-Forwarded-For.
const attempts = new Map<string, { until: number; count: number }>()

export function limitLogins(event: H3Event, login: string) {
	const now = Date.now()

	for (const [key, value] of attempts) {
		if (value.until <= now) attempts.delete(key)
	}

	function check(key: string, limit: number) {
		const entry = attempts.get(key) ?? { until: now + 60000, count: 0 }

		if (entry.count >= limit || attempts.size >= 10000) {
			setResponseHeader(event, 'Retry-After', Math.ceil((entry.until - now) / 1000))
			throw createError({ statusCode: 429 })
		}

		entry.count++
		attempts.set(key, entry)
	}

	check('ip:' + getRequestIP(event), 60)
	check('login:' + login.toLowerCase(), 6)
}
