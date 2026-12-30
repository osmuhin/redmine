import type { CookieJar } from 'tough-cookie'

export class RedmineError extends Error {
	statusCode: number
	code: string

	/** Сохраняет HTTP-статус и внутренний код причины без тела ответа Redmine. */
	constructor(statusCode: number, code = 'redmine_error') {
		super(code)
		this.statusCode = statusCode
		this.code = code
	}
}

/** Headers.set может включить значение в текст исключения. Проверяем секреты до передачи в Headers. */
export function secretHeader(value: string) {
	if (typeof value !== 'string' || /[^\x20-\x7e]/.test(value)) {
		throw new RedmineError(502, 'invalid_response')
	}

	return value
}

/**
 * Разрешает только адреса внутри каталога установки Redmine без встроенных реквизитов.
 * Относительный Location отсчитывается от страницы, которая вернула перенаправление.
 */
export function localUrl(base: URL, path: string, from = base) {
	const url = URL.parse(path, from)

	if (!url || url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || url.username || url.password) {
		throw new RedmineError(502, 'invalid_url')
	}

	return url
}

/** Выполняет один запрос без автоматических переходов. Вызывающий код решает, как обработать статус и cookies. */
export async function send(url: URL, options: { headers: Headers; signal: AbortSignal; method?: string; body?: BodyInit }) {
	try {
		return await fetch(url, { ...options, redirect: 'manual' })
	} catch {
		throw new RedmineError(options.signal.aborted ? 504 : 502, 'network')
	}
}

/** Применяет все Set-Cookie к адресу запроса с учётом пути и домена каждой cookie. */
export function applyCookies(jar: CookieJar, url: URL, response: Response) {
	for (const cookie of response.headers.getSetCookie()) {
		jar.setCookieSync(cookie, url.href, { ignoreError: true })
	}
}

/** Заменяет ошибку разбора JSON, которая может содержать фрагмент ответа Redmine. */
export async function readJson<T>(response: Response): Promise<T> {
	try {
		return await response.json()
	} catch {
		throw new RedmineError(502, 'invalid_response')
	}
}

/** Освобождает ненужный поток. Его обрыв после получения заголовков не меняет известный HTTP-статус. */
export async function discardBody(response: Response) {
	await response.body?.cancel().catch(() => {})
}

/** Распознаёт HTML и XHTML независимо от регистра заголовка и параметра кодировки. */
export function isHtml(type?: string | null) {
	const mime = type?.split(';')[0]?.trim().toLowerCase()

	return mime === 'text/html' || mime === 'application/xhtml+xml'
}
