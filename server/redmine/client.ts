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

type Access = ReturnType<typeof requireRedmine>
type Collection = 'issues' | 'time_entries'

// Переход на другую страницу не должен отправить ключ или cookies за пределы Redmine.
export async function redmineList<T extends { id: number }>(access: Access, collection: Collection, filters: Record<string, string>) {
	const url = new URL(collection + '.json', access.base)
	const headers = new Headers({ Accept: 'application/json' })

	if (access.apiKey) headers.set('X-Redmine-API-Key', access.apiKey)
	else {
		const cookie = CookieJar.deserializeSync(access.cookies).getCookieStringSync(url.href)

		if (!cookie) throw createError({ statusCode: 401 })

		headers.set('Cookie', cookie)
	}

	const signal = AbortSignal.timeout(15000)
	const rows = new Map<number, T>()
	let offset = 0

	do {
		url.search = new URLSearchParams({ ...filters, limit: '100', offset: String(offset) }).toString()

		const response = await fetch(url, { signal, headers, redirect: 'manual' }).catch(() => {
			throw createError({ statusCode: signal.aborted ? 504 : 502 })
		})

		if (!response.ok) {
			await response.body?.cancel()
			throw createError({ statusCode: [401, 403, 429].includes(response.status) ? response.status : 502 })
		}

		const page = await response.json().catch(() => null)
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
