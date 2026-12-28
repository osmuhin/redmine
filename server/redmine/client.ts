import type { H3Event } from 'h3'
import { CookieJar } from 'tough-cookie'
import { sessionCookie } from '../auth/http'
import { readRedmineAccess } from '../auth/sessions'

export function requireRedmine(event: H3Event) {
	setResponseHeader(event, 'Cache-Control', 'private, no-store')

	const access = readRedmineAccess(event.context.db, getCookie(event, sessionCookie))

	if (!access) throw createError({ statusCode: 401 })

	return access
}

export type Access = ReturnType<typeof requireRedmine>
type Collection = 'issues' | 'time_entries'

export function positiveId(value: string | undefined) {
	if (!value || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) throw createError({ statusCode: 400 })

	return Number(value)
}

export async function redmineRequest(access: Access, path: string, query: Record<string, string>, signal: AbortSignal) {
	const url = new URL(path, access.base)

	if (url.origin !== access.base.origin || !url.pathname.startsWith(access.base.pathname)) throw createError({ statusCode: 502 })

	url.search = new URLSearchParams(query).toString()

	const headers = new Headers({ Accept: path.startsWith('attachments/') ? '*/*' : 'application/json' })

	if (access.apiKey) headers.set('X-Redmine-API-Key', access.apiKey)
	else {
		const cookie = CookieJar.deserializeSync(access.cookies).getCookieStringSync(url.href)

		if (!cookie) throw createError({ statusCode: 401 })

		headers.set('Cookie', cookie)
	}

	// Не передаём ключ или cookies при перенаправлении.
	const response = await fetch(url, { signal, headers, redirect: 'manual' }).catch(() => {
		throw createError({ statusCode: signal.aborted ? 504 : 502 })
	})

	if (!response.ok) {
		await response.body?.cancel()
		throw createError({ statusCode: [401, 403, 404, 429].includes(response.status) ? response.status : 502 })
	}

	return response
}

export async function redmineJson<T>(access: Access, path: string, query: Record<string, string> = {}, signal = AbortSignal.timeout(15000)): Promise<T> {
	const response = await redmineRequest(access, path, query, signal)

	return response.json().catch(() => {
		throw createError({ statusCode: 502 })
	})
}

export async function redmineList<T extends { id: number }>(access: Access, collection: Collection, filters: Record<string, string>) {
	const signal = AbortSignal.timeout(15000)
	const rows = new Map<number, T>()
	let offset = 0

	do {
		const query = { ...filters, limit: '100', offset: String(offset) }
		const page = await redmineJson<Record<Collection, T[]> & { offset: number; total_count: number }>(access, collection + '.json', query, signal)
		const items: T[] = page?.[collection]

		if (!Array.isArray(items) || page.offset !== offset || !Number.isSafeInteger(page.total_count) || page.total_count < 0) {
			throw createError({ statusCode: 502 })
		}

		const previousSize = rows.size

		for (const item of items) {
			if (!Number.isSafeInteger(item?.id) || item.id < 1) throw createError({ statusCode: 502 })

			rows.set(item.id, item)
		}

		// В старых версиях фактический размер страницы может быть меньше запрошенного.
		offset += items.length

		if (offset >= page.total_count) return Array.from(rows.values())
		if (previousSize === rows.size) throw createError({ statusCode: 502 })
	} while (true)
}
