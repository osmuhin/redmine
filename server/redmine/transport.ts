import { CookieJar, type SerializedCookieJar } from 'tough-cookie'

export interface Access {
	base: URL
	userId: number
	apiKey?: string
	cookies: SerializedCookieJar
	saveCookies?: (cookies: SerializedCookieJar) => void
}

export class RedmineError extends Error {
	statusCode: number
	code: string

	constructor(statusCode: number, code = 'redmine_error') {
		super(code)
		this.statusCode = statusCode
		this.code = code
	}
}

export function validId(id: number) {
	if (!Number.isSafeInteger(id) || id < 1) {
		throw new RedmineError(400, 'invalid_id')
	}

	return id
}

export async function discardBody(response: Response) {
	await response.body?.cancel().catch(() => {})
}

export function isHtml(type?: string | null) {
	const mime = type?.split(';')[0]?.trim().toLowerCase()

	return mime === 'text/html' || mime === 'application/xhtml+xml'
}

type Params = Record<string, string | number | undefined>
type Collection = 'issues' | 'time_entries' | 'projects' | 'memberships'

interface RequestOptions {
	query?: Params
	method?: 'POST' | 'PUT' | 'DELETE'
	body?: BodyInit
	contentType?: string
	signal?: AbortSignal
	web?: { referer?: string; csrf?: string; ajax?: boolean }
}

export function transport(access: Access) {
	const { base, apiKey } = access
	const jar = CookieJar.deserializeSync(access.cookies)

	function local(path: string) {
		const url = new URL(path, base)

		if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || url.username || url.password) {
			throw new RedmineError(502, 'invalid_url')
		}

		return url
	}

	async function request(path: string, options: RequestOptions = {}) {
		const url = local(path)
		const { web, method, body, query, contentType, signal = AbortSignal.timeout(15000) } = options
		const headers = new Headers()

		for (const [name, value] of Object.entries(query ?? {})) {
			if (value !== undefined) {
				url.searchParams.set(name, String(value))
			}
		}

		if (!web && apiKey) {
			headers.set('X-Redmine-API-Key', apiKey)
		} else {
			const cookie = jar.getCookieStringSync(url.href)

			if (!cookie) {
				throw new RedmineError(401, 'web_session_expired')
			}

			headers.set('Cookie', cookie)
		}

		if (web) {
			headers.set('Accept', web.ajax ? 'text/javascript, application/javascript, */*; q=0.01' : 'text/html')

			if (web.ajax) {
				headers.set('X-Requested-With', 'XMLHttpRequest')
			}

			if (web.referer) {
				headers.set('Referer', local(web.referer).href)
			}

			if (web.csrf) {
				headers.set('X-CSRF-Token', web.csrf)
			}

			if (method) {
				headers.set('Origin', base.origin)
			}
		} else {
			headers.set('Accept', path.startsWith('attachments/download/') ? '*/*' : 'application/json')
		}

		if (contentType) {
			headers.set('Content-Type', contentType)
		}

		const response = await fetch(url, { signal, headers, method, body, redirect: 'manual' }).catch(() => {
			throw new RedmineError(signal.aborted ? 504 : 502, 'network')
		})

		const sentCookie = headers.get('cookie')

		// Параллельный запрос из того же клиента мог уже заменить отправленные cookies.
		if (sentCookie && response.headers.has('set-cookie') && sentCookie === jar.getCookieStringSync(url.href)) {
			for (const cookie of response.headers.getSetCookie()) {
				jar.setCookieSync(cookie, url.href, { ignoreError: true })
			}

			try {
				access.saveCookies?.(jar.serializeSync())
			} catch {
				// Сохраняем отказ Redmine. После успешной записи клиент комментариев ещё сверит историю.
				if (response.ok) {
					await discardBody(response)

					throw new RedmineError(500, 'session_update_failed')
				}
			}
		}

		if (!response.ok) {
			await discardBody(response)

			const location = response.headers.get('location')

			if (web && (response.status === 401 || (location && URL.parse(location, url)?.pathname === local('login').pathname))) {
				throw new RedmineError(401, 'web_session_expired')
			}

			const status = [400, 401, 403, 404, 409, 413, 422, 429].includes(response.status) ? response.status : 502

			throw new RedmineError(status)
		}

		return response
	}

	async function json<T>(path: string, options: RequestOptions = {}): Promise<T> {
		const response = await request(path, options)

		return response.json().catch(() => {
			throw new RedmineError(502, 'invalid_response')
		})
	}

	async function write(method: 'POST' | 'PUT' | 'DELETE', path: string, payload?: object) {
		const response = await request(path, { method, contentType: 'application/json', body: payload ? JSON.stringify(payload) : undefined })

		await discardBody(response)

		if (isHtml(response.headers.get('content-type'))) {
			throw new RedmineError(502, 'invalid_response')
		}
	}

	async function list<T extends { id: number }>(collection: Collection, filters: Params, path = collection + '.json', signal = AbortSignal.timeout(15000)) {
		const rows = new Map<number, T>()
		let offset = 0

		do {
			const query = { ...filters, limit: 100, offset }
			const page = await json<Record<Collection, T[]> & { offset: number; total_count: number }>(path, { query, signal })
			const items: T[] = page?.[collection]

			if (!Array.isArray(items) || page.offset !== offset || !Number.isSafeInteger(page.total_count) || page.total_count < 0) {
				throw new RedmineError(502, 'invalid_page')
			}

			const previousSize = rows.size

			for (const item of items) {
				if (!Number.isSafeInteger(item?.id) || item.id < 1) {
					throw new RedmineError(502, 'invalid_page')
				}

				rows.set(item.id, item)
			}

			// Старый Redmine может вернуть меньше записей, чем запрошено.
			offset += items.length

			if (offset >= page.total_count) {
				return Array.from(rows.values())
			}

			if (previousSize === rows.size) {
				throw new RedmineError(502, 'invalid_page')
			}
		} while (true)
	}

	return { request, json, list, write, local }
}

export type Transport = ReturnType<typeof transport>
