import { parse } from 'node-html-parser'
import { CookieJar, type SerializedCookieJar } from 'tough-cookie'
import { applyCookies, discardBody, localUrl, readJson, secretHeader, send } from './http.ts'
import { currentUserPath, getWebUserId, parseCurrentUser } from './user.ts'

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
		let url = localUrl(base, path)

		for (let redirects = 0; redirects <= 5; redirects++) {
			const headers = new Headers({ cookie: secretHeader(jar.getCookieStringSync(url.href)) })

			if (form) {
				headers.set('Origin', base.origin)
				headers.set('Referer', url.href)
			}

			const response = await send(url, { method: form ? 'POST' : 'GET', body: form, headers, signal })

			applyCookies(jar, url, response)

			if (response.status === 200) {
				return { url, html: parse(await response.text()) }
			}

			await discardBody(response)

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

			url = localUrl(base, location, url)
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
		const url = localUrl(base, currentUserPath)
		const headers = new Headers({ Accept: 'application/json' })

		if (basic) {
			headers.set('Authorization', 'Basic ' + Buffer.from(basic.login + ':' + basic.password).toString('base64'))
		} else {
			headers.set('Cookie', secretHeader(jar.getCookieStringSync(url.href)))
		}

		const response = await send(url, { headers, signal })

		if (!response.ok) {
			await discardBody(response)

			if (response.status === 401 && !basic) {
				return null
			}

			throw new RedmineAuthError([401, 403, 429].includes(response.status) ? response.status : 502)
		}

		const profile = parseCurrentUser(await readJson(response))

		// Ответ REST с отказом или отдельной Basic-авторизацией может сбросить рабочую веб-сессию.
		if (!basic) {
			applyCookies(jar, url, response)
		}

		return profile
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
	const action = localUrl(base, form?.getAttribute('action') || page.url.href, page.url)
	const token = form?.querySelector('input[name="authenticity_token"]')?.getAttribute('value')

	if (!token || action.href !== localUrl(base, 'login').href || form?.getAttribute('method')?.toLowerCase() !== 'post') {
		throw new RedmineAuthError()
	}

	if (form.querySelector('input[name="captcha"], input[name="twofa_code"]')) {
		throw new RedmineAuthError(403)
	}

	const fields = new URLSearchParams({ authenticity_token: token, username: credentials.login, password: credentials.password })
	const guestCookies = jar.getCookieStringSync(base.href)
	let checkingProfile = false

	try {
		const { html, url } = await web.open('login', fields)

		if (html.querySelector('input[name="twofa_code"], input[name="otp"], input[name="new_password"], input[name="captcha"]') || /\/(twofa|lost_password|password)(\/|$)/.test(url.pathname)) {
			throw new RedmineAuthError(403)
		}

		if (html.querySelector('input[name="password"]')) {
			throw new RedmineAuthError(401)
		}

		checkingProfile = true

		const webId = getWebUserId(html, base)
		const webProfile = await web.current()
		let profile = webProfile

		// На старой установке REST может не принимать cookies. Сначала нужен подтверждённый веб-вход.
		if (!profile && webId !== null && !credentials.login.includes(':')) {
			profile = await web.current(credentials)
		}

		if (!profile || !jar.getCookieStringSync(base.href)) {
			throw new RedmineAuthError()
		}

		const { user, apiKey } = profile

		if (webId !== null && webId !== user.id) {
			throw new RedmineAuthError()
		}

		if (user.login && user.login.toLowerCase() !== credentials.login.toLowerCase()) {
			throw new RedmineAuthError()
		}

		// После входа Basic не повторяется. Для следующих REST-запросов нужен рабочий способ авторизации.
		if (!webProfile && !apiKey) {
			throw new RedmineAuthError()
		}

		const name = [user.firstname, user.lastname].filter(Boolean).join(' ').trim() || credentials.login

		return {
			user: { id: user.id, name },
			cookies: jar.serializeSync(),
			apiKey
		}
	} catch (error) {
		// Redmine мог выдать сессию ещё до сбоя при переходе с формы на страницу профиля.
		const cookies = jar.getCookieStringSync(base.href)

		if (cookies && (checkingProfile || cookies !== guestCookies)) {
			await logoutRedmine(base, jar.serializeSync()).catch(() => {})
		}

		throw error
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
