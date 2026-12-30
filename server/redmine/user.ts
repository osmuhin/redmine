import type { HTMLElement } from 'node-html-parser'
import { localUrl, RedmineError } from './transport.ts'

export const currentUserPath = 'users/current.json'

type CurrentUserResponse = {
	user?: {
		id: number
		login?: string
		firstname?: string
		lastname?: string
		api_key?: string
	}
}

/** Возвращает null при отсутствии ссылки. Некорректная ссылка не подтверждает личность пользователя. */
export function getWebUserId(html: HTMLElement, base: URL) {
	const href = html.querySelector('#loggedas a[href]')?.getAttribute('href')

	if (!href) {
		return null
	}

	const path = localUrl(base, href).pathname.slice(base.pathname.length)
	const id = Number(path.match(/^users\/([1-9]\d*)\/?$/)?.[1])

	if (!Number.isSafeInteger(id)) {
		throw new RedmineError(502, 'invalid_response')
	}

	return id
}

/** Проверяет REST-профиль и отделяет персональный ключ от данных, доступных через currentUser(). */
export function parseCurrentUser(data: CurrentUserResponse) {
	const user = data?.user

	if (!user || !Number.isSafeInteger(user.id) || user.id < 1) {
		throw new RedmineError(502, 'invalid_response')
	}

	const { id, login = '', firstname = '', lastname = '' } = user

	if (typeof login !== 'string' || typeof firstname !== 'string' || typeof lastname !== 'string') {
		throw new RedmineError(502, 'invalid_response')
	}

	const apiKey = typeof user.api_key === 'string' ? user.api_key.trim() || undefined : undefined

	return { user: { id, login, firstname, lastname }, apiKey }
}
