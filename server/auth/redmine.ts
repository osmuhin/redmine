import { parse } from 'node-html-parser'
import { CookieJar, type SerializedCookieJar } from 'tough-cookie'

export type Credentials = { login: string; password: string }
export type WebSession = { name: string; cookies: SerializedCookieJar }

export class RedmineAuthError extends Error {
	status: number

	/** Сохраняет статус ошибки входа без формы Redmine, логина и пароля в сообщении. */
	constructor(status = 502) {
		super('Redmine authentication failed')
		this.status = status
	}
}

/**
 * Создаёт клиент для одной операции входа или выхода из Redmine.
 * Все её запросы используют одно хранилище cookies и общий срок ожидания.
 *
 * @param timeout - Общий лимит времени в миллисекундах.
 */
function webClient(base: URL, jar: CookieJar, timeout: number) {
	const signal = AbortSignal.timeout(timeout)

	/**
	 * Загружает страницу или отправляет форму, сохраняя cookies каждого ответа.
	 * Следует максимум по пяти перенаправлениям внутри установки Redmine. После POST переходит по GET.
	 *
	 * @returns Конечный URL и разобранная HTML-страница.
	 */
	async function open(path: string, form?: URLSearchParams) {
		let url = new URL(path, base)

		for (let redirects = 0; redirects <= 5; redirects++) {
			const headers = new Headers({ cookie: jar.getCookieStringSync(url.href) })

			if (form) {
				headers.set('Origin', base.origin)
				headers.set('Referer', url.href)
			}

			const response = await fetch(url, {
				method: form ? 'POST' : 'GET',
				body: form,
				redirect: 'manual',
				headers,
				signal
			})

			for (const cookie of response.headers.getSetCookie()) jar.setCookieSync(cookie, url.href, { ignoreError: true })

			if (response.status === 200) {
				return { url, html: parse(await response.text()) }
			}

			await response.body?.cancel().catch(() => {})

			if (response.status === 429) {
				throw new RedmineAuthError(429)
			}

			if (form && (response.status === 401 || response.status === 403)) {
				throw new RedmineAuthError(response.status)
			}

			const location = response.headers.get('location')

			if (!location || ![301, 302, 303].includes(response.status)) {
				throw new RedmineAuthError()
			}

			url = new URL(location, url)

			if (url.origin !== base.origin || url.username || url.password || !url.pathname.startsWith(base.pathname)) {
				throw new RedmineAuthError()
			}

			form = undefined
		}

		throw new RedmineAuthError()
	}

	/**
	 * Запрашивает REST-профиль по cookies или переданным реквизитам HTTP Basic.
	 * Ответ Basic не меняет cookies активной веб-сессии.
	 *
	 * @returns Профиль с проверенным ID либо `null`, если REST отклонил cookies с кодом 401.
	 */
	async function current(basic?: Credentials) {
		const url = new URL('users/current.json', base)
		const headers = new Headers({ Accept: 'application/json' })

		if (basic) {
			headers.set('Authorization', 'Basic ' + Buffer.from(basic.login + ':' + basic.password).toString('base64'))
		} else {
			headers.set('Cookie', jar.getCookieStringSync(url.href))
		}

		const response = await fetch(url, { headers, signal, redirect: 'manual' })

		if (!response.ok) {
			await response.body?.cancel().catch(() => {})

			if (response.status === 401 && !basic) {
				return null
			}

			throw new RedmineAuthError([401, 403, 429].includes(response.status) ? response.status : 502)
		}

		const { user } = await response.json()

		if (!Number.isSafeInteger(user?.id) || user.id <= 0) {
			throw new RedmineAuthError()
		}

		// Ответ REST с отказом или отдельной Basic-авторизацией может сбросить рабочую веб-сессию.
		if (!basic) {
			for (const cookie of response.headers.getSetCookie()) jar.setCookieSync(cookie, url.href, { ignoreError: true })
		}

		return user
	}

	return { open, current }
}

/**
 * Входит через штатную форму с CSRF-токеном и сверяет REST-профиль с данными веб-страницы.
 * Если REST отклоняет cookies, требует подтверждённый веб-профиль и персональный ключ от Basic.
 *
 * @param base - Проверенный базовый адрес Redmine с завершающим слешем.
 * @returns Профиль для обёртки, cookies веб-сессии и персональный ключ, если Redmine его выдал.
 * @throws RedmineAuthError при отказе во входе, дополнительной проверке или несовпадении учётных записей.
 */
export async function loginRedmine(base: URL, credentials: Credentials) {
	const jar = new CookieJar()
	const web = webClient(base, jar, 12000)
	const page = await web.open('login')
	const form = page.html.querySelectorAll('form').find(item => item.querySelector('input[name="password"]') && item.querySelector('input[name="username"]'))
	const action = new URL(form?.getAttribute('action') || page.url.href, page.url)
	const token = form?.querySelector('input[name="authenticity_token"]')?.getAttribute('value')

	if (!token || action.href !== new URL('login', base).href || form?.getAttribute('method')?.toLowerCase() !== 'post') {
		throw new RedmineAuthError()
	}

	if (form.querySelector('input[name="captcha"], input[name="twofa_code"]')) {
		throw new RedmineAuthError(403)
	}

	const fields = new URLSearchParams({ authenticity_token: token, username: credentials.login, password: credentials.password })
	const { html, url } = await web.open('login', fields)

	if (html.querySelector('input[name="twofa_code"], input[name="otp"], input[name="new_password"], input[name="captcha"]') || /\/(twofa|lost_password|password)(\/|$)/.test(url.pathname)) {
		throw new RedmineAuthError(403)
	}

	if (html.querySelector('input[name="password"]')) {
		throw new RedmineAuthError(401)
	}

	const profile = html.querySelector('#loggedas a[href]')?.getAttribute('href')
	const webId = profile && new URL(profile, base).pathname.match(/\/users\/(\d+)\/?$/)?.[1]

	const webUser = await web.current()
	let user = webUser

	// На старой установке REST может не принимать cookies. Сначала нужен подтверждённый веб-вход.
	if (!user && webId && !credentials.login.includes(':')) {
		user = await web.current(credentials)
	}

	if (!user || (webId && Number(webId) !== user.id) || !jar.getCookieStringSync(base.href)) {
		throw new RedmineAuthError()
	}

	if (user.login && user.login.toLowerCase() !== credentials.login.toLowerCase()) {
		throw new RedmineAuthError()
	}

	const apiKey = typeof user.api_key === 'string' ? user.api_key.trim() || undefined : undefined

	// После входа Basic не повторяется. Для следующих REST-запросов нужен рабочий способ авторизации.
	if (!webUser && !apiKey) {
		throw new RedmineAuthError()
	}

	const name = [user.firstname, user.lastname].filter(Boolean).join(' ').trim() || credentials.login

	return {
		user: { id: Number(user.id), name },
		cookies: jar.serializeSync(),
		apiKey
	}
}

/**
 * Пытается закрыть указанную веб-сессию Redmine за три секунды.
 * Запрашивает страницу с её cookies и отправляет форму выхода только при наличии CSRF-токена.
 */
export async function logoutRedmine(base: URL, cookies: SerializedCookieJar) {
	const web = webClient(base, CookieJar.deserializeSync(cookies), 3000)
	const { html } = await web.open('')

	const token = html.querySelector('form[action$="/logout"] input[name="authenticity_token"]')?.getAttribute('value')
		|| html.querySelector('meta[name="csrf-token"]')?.getAttribute('content')

	if (token) {
		await web.open('logout', new URLSearchParams({ authenticity_token: token }))
	}
}
