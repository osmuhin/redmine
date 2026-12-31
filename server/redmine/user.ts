import type { HTMLElement } from 'node-html-parser'
import { isPositiveId, parsePositiveId } from '#shared/utils/id'
import { isRecord, localUrl, RedmineError, secretHeader } from './http.ts'

export const currentUserPath = 'users/current.json'

/** Возвращает null при отсутствии ссылки. Некорректная ссылка не подтверждает личность пользователя. */
export function getWebUserId(html: HTMLElement, base: URL) {
	const href = html.querySelector('#loggedas a[href]')?.getAttribute('href')

	if (!href) {
		return null
	}

	const path = localUrl(base, href).pathname.slice(base.pathname.length)
	const id = parsePositiveId(path.match(/^users\/([^/]+)\/?$/)?.[1])

	if (id === undefined) {
		throw new RedmineError(502, 'invalid_response')
	}

	return id
}

/** Проверяет REST-профиль и отделяет персональный ключ от данных, доступных через currentUser(). */
export function parseCurrentUser(data: Record<string, unknown>) {
	const user = data.user

	if (!isRecord(user) || !isPositiveId(user.id)) {
		throw new RedmineError(502, 'invalid_response')
	}

	const { id, login = '', firstname = '', lastname = '' } = user

	if (typeof login !== 'string' || typeof firstname !== 'string' || typeof lastname !== 'string') {
		throw new RedmineError(502, 'invalid_response')
	}

	const apiKey = user.api_key == null ? undefined : secretHeader(user.api_key).trim() || undefined

	return { user: { id, login, firstname, lastname }, apiKey }
}
