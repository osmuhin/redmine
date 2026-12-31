import { CookieJar, type SerializedCookieJar } from 'tough-cookie'
import { isPositiveId } from '#shared/utils/id'
import { applyCookies, discardBody, isHtml, localUrl, readJson, readText, RedmineError, secretHeader, send } from './http.ts'
import { checkedItem, type Collection, type CollectionItem } from './responses.ts'

interface Cookies {
	cookies: SerializedCookieJar
	saveCookies: (cookies: SerializedCookieJar) => void
}

export interface Access {
	base: URL
	userId: number
	apiKey?: string
	binding: string
	readCookies: () => Cookies | null
	isActive: () => boolean
}

const pending = new Map<string, Promise<void>>()

/** До получения Set-Cookie следующий запрос этого устройства не должен отправлять старую cookie. */
function withSessionCookies(session: Access, signal: AbortSignal, run: (cookies: Cookies) => Promise<Response>) {
	const { binding } = session
	const previous = pending.get(binding) ?? Promise.resolve()
	const result = Promise.withResolvers<Response>()

	// Отмена завершает ожидание вызывающего кода. Следующий запрос всё ещё ждёт предыдущий.
	const cancel = () => result.reject(new RedmineError(504, 'network'))

	signal.addEventListener('abort', cancel, { once: true })

	const current = previous.then(async () => {
		signal.removeEventListener('abort', cancel)

		if (signal.aborted) {
			return
		}

		try {
			const cookies = session.readCookies()

			if (!cookies) {
				throw new RedmineError(401, 'session_expired')
			}

			result.resolve(await run(cookies))
		} catch (error) {
			result.reject(error)
		}
	}).finally(() => {
		if (pending.get(binding) === current) {
			pending.delete(binding)
		}
	})

	pending.set(binding, current)

	return result.promise
}

/** Проверяет, что ID можно точно представить положительным целым числом и подставить в путь запроса. */
export function validId(id: number) {
	if (!isPositiveId(id)) {
		throw new RedmineError(400, 'invalid_id')
	}

	return id
}

type Params = Record<string, string | number | undefined>

interface RequestOptions {
	query?: Params
	method?: 'POST' | 'PUT' | 'DELETE'
	body?: BodyInit
	contentType?: string
	signal?: AbortSignal
	timeout?: number
	web?: { referer?: string; csrf?: string; ajax?: boolean }
}

/**
 * Создаёт HTTP-клиент для одной сессии Redmine.
 * Запросы с ключом независимы. Для запросов с cookies берёт актуальную версию сессии из хранилища.
 */
export function transport(access: Access) {
	const { base, apiKey } = access

	/**
	 * Отправляет один запрос на проверенный адрес без автоматических перенаправлений.
	 * Для REST предпочитает персональный ключ. Обновляет cookies только при работе через веб-сессию.
	 *
	 * @param options - Параметры запроса. Поле `web` включает веб-сессию и при необходимости заголовки AJAX и CSRF.
	 * @returns Успешный ответ с непрочитанным телом. Вызывающий код должен прочитать или закрыть поток.
	 * @throws RedmineError при отказе Redmine, истечении веб-сессии, сетевой ошибке или отмене запроса.
	 */
	async function request(path: string, { signal: cancel, timeout = 15000, ...options }: RequestOptions = {}) {
		const deadline = AbortSignal.timeout(timeout)
		const signal = cancel ? AbortSignal.any([cancel, deadline]) : deadline

		if (signal.aborted) {
			throw new RedmineError(504, 'network')
		}

		if (options.web || !apiKey) {
			return withSessionCookies(access, signal, current => dispatch(path, options, signal, current))
		}

		if (!access.isActive()) {
			throw new RedmineError(401, 'session_expired')
		}

		return dispatch(path, options, signal)
	}

	async function dispatch(path: string, options: RequestOptions, signal: AbortSignal, session?: Cookies) {
		const url = localUrl(base, path)
		const { web, method, body, query, contentType } = options
		const headers = new Headers()
		const jar = session && CookieJar.deserializeSync(session.cookies)

		for (const [name, value] of Object.entries(query ?? {})) {
			if (value !== undefined) {
				url.searchParams.set(name, String(value))
			}
		}

		if (!session && apiKey) {
			headers.set('X-Redmine-API-Key', secretHeader(apiKey))
		} else {
			const cookie = jar?.getCookieStringSync(url.href)

			if (!cookie) {
				throw new RedmineError(401, 'web_session_expired')
			}

			headers.set('Cookie', secretHeader(cookie))
		}

		if (web) {
			headers.set('Accept', web.ajax ? 'text/javascript, application/javascript, */*; q=0.01' : 'text/html')

			if (web.ajax) {
				headers.set('X-Requested-With', 'XMLHttpRequest')
			}

			if (web.referer) {
				headers.set('Referer', localUrl(base, web.referer).href)
			}

			if (web.csrf) {
				headers.set('X-CSRF-Token', secretHeader(web.csrf))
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

		const response = await send(url, { signal, headers, method, body })

		if (session && jar && response.headers.has('set-cookie')) {
			applyCookies(jar, url, response)

			try {
				session.saveCookies(jar.serializeSync())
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

			if (session) {
				const location = response.status >= 300 && response.status < 400 ? response.headers.get('location') : null
				const toLogin = location && localUrl(base, location, url).pathname === localUrl(base, 'login').pathname

				if (response.status === 401 || toLogin) {
					throw new RedmineError(401, 'web_session_expired')
				}
			}

			const status = [400, 401, 403, 404, 409, 413, 422, 429].includes(response.status) ? response.status : 502

			throw new RedmineError(status)
		}

		// В частности, 202 подтверждает только приём запроса, а не завершение записи.
		if (method && !web && response.status !== 200 && response.status !== 204 && !(method === 'POST' && response.status === 201)) {
			await discardBody(response)

			throw new RedmineError(502, 'invalid_response')
		}

		return response
	}

	/** Разбирает тело ответа как JSON. Проверка структуры полученного объекта остаётся за вызывающим методом. */
	async function json(path: string, options: RequestOptions = {}) {
		return readJson(await request(path, options))
	}

	/**
	 * Выполняет REST-запись без возвращаемого ресурса.
	 * Старый Redmine может прислать пустое тело или {} вместо 204.
	 */
	async function write(method: 'POST' | 'PUT' | 'DELETE', path: string, payload?: object) {
		const response = await request(path, { method, contentType: 'application/json', body: payload ? JSON.stringify(payload) : undefined })

		if (response.status === 204) {
			return
		}

		if (isHtml(response.headers.get('content-type'))) {
			await discardBody(response)

			throw new RedmineError(502, 'invalid_response')
		}

		const body = (await readText(response)).trim()

		if (body && !/^\{\s*\}$/.test(body)) {
			throw new RedmineError(502, 'invalid_response')
		}
	}

	/**
	 * Загружает коллекцию страницами по 100 записей до `total_count` и удаляет дубли по ID.
	 * Сдвигает `offset` на фактическую длину страницы, поскольку Redmine может уменьшить лимит.
	 *
	 * @param signal - Общий сигнал отмены для всех страниц коллекции.
	 * @throws RedmineError с кодом `invalid_page` при неверном смещении, некорректных данных или отсутствии прогресса.
	 */
	async function list<K extends Collection>(collection: K, filters: Params, path = collection + '.json', signal = AbortSignal.timeout(15000)) {
		const rows = new Map<number, CollectionItem<K>>()
		let offset = 0
		let expectedTotal: number | undefined

		do {
			const query = { ...filters, limit: 100, offset }
			const page = await json(path, { query, signal })
			const items = page[collection]
			const total = page.total_count

			if (!Array.isArray(items) || page.offset !== offset || typeof total !== 'number' || !Number.isSafeInteger(total) || total < 0) {
				throw new RedmineError(502, 'invalid_page')
			}

			const previousSize = rows.size

			for (const item of items) {
				const row = checkedItem(collection, item)

				rows.set(row.id, row)
			}

			// Даже последняя непустая страница должна добавлять хотя бы один новый ID.
			if (previousSize === rows.size && (items.length > 0 || offset < total)) {
				throw new RedmineError(502, 'invalid_page')
			}

			// Старый Redmine может вернуть меньше записей, чем запрошено.
			offset += items.length

			// Итог времени требует ровно столько уникальных записей, сколько объявлено на первой странице.
			if (collection === 'time_entries') {
				expectedTotal ??= total

				if (total !== expectedTotal || rows.size !== offset || offset > expectedTotal) {
					throw new RedmineError(502, 'invalid_page')
				}
			}

			if (offset >= total) {
				return Array.from(rows.values())
			}
		} while (true)
	}

	return { base, request, json, list, write }
}

export type Transport = ReturnType<typeof transport>
