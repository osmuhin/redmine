import type { H3Event } from 'h3'
import type { Credentials } from '#server/redmine/auth'
import { isLocalHttp, readSession } from './sessions'

export const sessionCookie = 'redmine_wrapper'

export function cookieOptions(url: URL) {
	return { path: '/', httpOnly: true, secure: !isLocalHttp(url), sameSite: 'lax' as const }
}

export function getAuthSession(event: H3Event) {
	return readSession(event.context.db, getCookie(event, sessionCookie))
}

// Cookie общая для вкладок. Форма могла открыться до смены пользователя.
export function requireProfileSession(event: H3Event, userId: unknown) {
	const session = getAuthSession(event)

	if (!session) {
		throw createError({ statusCode: 401 })
	}

	if (session.user.id !== userId) {
		throw createError({ statusCode: 409 })
	}

	return session
}

export function requireRecentPassword(event: H3Event, userId: unknown) {
	const session = requireProfileSession(event, userId)

	if (session.needsPassword) {
		throw createError({ statusCode: 428 })
	}

	return session
}

/**
 * Проверяет источник запроса к авторизации и требует JSON. HTTP разрешён только для локального адреса.
 *
 * @returns Проверенный источник и параметры установки или удаления сессионной cookie с учётом протокола.
 * @throws Ошибку 403 при несовпадении источника и 415 при неподдерживаемом типе содержимого.
 */
export function requireAuthPost(event: H3Event) {
	setResponseHeader(event, 'Cache-Control', 'no-store')

	const origin = getRequestHeader(event, 'origin')
	const site = getRequestHeader(event, 'sec-fetch-site')

	if (!origin || !URL.canParse(origin) || (site && site !== 'same-origin')) {
		throw createError({ statusCode: 403 })
	}

	const url = new URL(origin)

	if (url.host !== getRequestHost(event) || (url.protocol !== 'https:' && !isLocalHttp(url))) {
		throw createError({ statusCode: 403 })
	}

	if (getRequestHeader(event, 'content-type')?.split(';')[0]?.trim() !== 'application/json') {
		throw createError({ statusCode: 415 })
	}

	return { origin: url, options: cookieOptions(url) }
}

export function readAuthBody<T>(event: H3Event) {
	const length = Number(getRequestHeader(event, 'content-length'))

	if (!Number.isSafeInteger(length) || length < 1) {
		throw createError({ statusCode: 400 })
	}

	if (length > 16384) {
		throw createError({ statusCode: 413 })
	}

	return readBody<T>(event, { strict: true })
}

/** Проверяет длину полей, убирает пробелы по краям логина и сохраняет пароль в исходном виде. */
export async function readCredentials(event: H3Event) {
	const body = await readAuthBody<Partial<Credentials> & { reference?: unknown }>(event)

	if (typeof body?.login !== 'string' || typeof body.password !== 'string') {
		throw createError({ statusCode: 400 })
	}

	const login = body.login.trim()
	const password = body.password

	if (!login || login.length > 255 || !password || password.length > 4096) {
		throw createError({ statusCode: 400 })
	}

	return { credentials: { login, password }, reference: body.reference }
}

// Лимит на процесс. Не доверяем произвольному X-Forwarded-For.
const attempts = new Map<string, { until: number; count: number }>()

/**
 * Ограничивает попытки входа в пределах процесса за минуту до 60 на IP и 6 на логин.
 * Перед проверкой удаляет истёкшие счётчики. Регистр букв в логине не учитывается.
 */
export function limitLogins(event: H3Event, login?: string) {
	const now = Date.now()

	for (const [key, value] of attempts) {
		if (value.until <= now) {
			attempts.delete(key)
		}
	}

	/** Увеличивает счётчик попыток или прерывает вход с HTTP 429 и заголовком `Retry-After`. */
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

	if (login) {
		check('login:' + login.toLowerCase(), 6)
	}
}
