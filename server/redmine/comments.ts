import { isDeepStrictEqual } from 'node:util'
import { parse } from 'node-html-parser'
import { isPositiveId, parsePositiveId } from '#shared/utils/id'
import { discardBody, localUrl, readText, RedmineError } from './http.ts'
import { editFields, isEnabled, journalActions, normalize } from './journal-form.ts'
import { validId, type Transport } from './transport.ts'
import type { Detail, Journal } from './types.ts'
import { getWebUserId } from './user.ts'

type Comment = Journal & { notes: string }
type Original = Pick<Comment, 'id' | 'notes' | 'private_notes'>

/** Выделяет записи истории с непустым текстом и сужает тип `notes` до строки. */
function isComment(item: Journal | undefined): item is Comment {
	return typeof item?.notes === 'string' && !!item.notes.trim()
}

/** Проверяет, что после изменения текста сохранились автор, приватность и остальные изменения записи. */
function sameMetadata(before: Journal, after: Journal) {
	return before.user?.id === after.user?.id
		&& (before.private_notes ?? false) === (after.private_notes ?? false)
		&& isDeepStrictEqual(before.details, after.details)
}

/** Отклоняет пустой комментарий и нормализует переводы строк, сохраняя значимые пробелы. */
function notes(value: string) {
	if (typeof value !== 'string' || !value.trim()) {
		throw new RedmineError(400, 'empty_comment')
	}

	return normalize(value)
}

/**
 * Объединяет REST-историю задачи и действия из веб-интерфейса Redmine.
 * Создание выполняется через REST, правка и удаление используют веб-сессию того же пользователя.
 *
 * @param userId - ID владельца сессии, с которым сверяется профиль на веб-странице.
 * @param getIssue - Метод чтения задачи от имени этого же пользователя.
 */
export function commentClient(http: Transport, userId: number, getIssue: (id: number, include: string) => Promise<Detail>) {
	/**
	 * Запрашивает задачу с `include=journals`. Структуру записей проверяет метод чтения задачи.
	 * Отсутствие раздела истории считается ошибкой, чтобы пропавший ответ не подтвердил удаление.
	 */
	async function history(id: number) {
		const { journals } = await getIssue(id, 'journals')

		if (!journals) {
			throw new RedmineError(502, 'missing_history')
		}

		return journals
	}

	/**
	 * Открывает страницу задачи с cookies, сверяет ID вошедшего пользователя и разбирает форму заметки.
	 *
	 * @returns HTML для поиска действий и признаки доступности обычных и приватных комментариев.
	 * @throws RedmineError при отсутствии профиля или несовпадении пользователя с владельцем сессии.
	 */
	async function issuePage(id: number) {
		const path = 'issues/' + validId(id)
		const response = await http.request(path, { web: {} })
		const html = parse(await readText(response))
		const webId = getWebUserId(html, http.base)

		if (webId === null) {
			throw new RedmineError(401, 'web_session_expired')
		}

		if (webId !== userId) {
			throw new RedmineError(403, 'wrong_account')
		}

		const form = html.querySelector('form#issue-form')
		const privateField = form?.querySelector('input[type=checkbox][name="issue[private_notes]"]')
		const canAdd = form?.getAttribute('action') === localUrl(http.base, path).pathname && isEnabled(form.querySelector('textarea[name="issue[notes]"]'))

		return { html, canAdd, canAddPrivate: canAdd && isEnabled(privateField) }
	}

	/**
	 * Выполняет запись один раз и подтверждает результат по свежей истории задачи.
	 * После сетевого сбоя или ошибки 5xx тоже читает историю, поскольку Redmine мог сохранить изменения.
	 *
	 * @param verify - Возвращает подтверждённый результат либо `undefined`, если данных недостаточно.
	 * @throws RedmineError с кодом `comment_unconfirmed`, если результат неизвестен. До повтора нужно сверить историю.
	 */
	async function confirmed<T>(id: number, write: () => Promise<void>, verify: (after: Journal[]) => T | undefined) {
		try {
			await write()
		} catch (error) {
			if (!(error instanceof RedmineError) || error.statusCode < 500) {
				throw error
			}
		}

		const after = await history(id).catch(() => null)
		const result = after && verify(after)

		if (result == null) {
			throw new RedmineError(502, 'comment_unconfirmed')
		}

		return result
	}

	/** Возвращает только видимые пользователю записи с текстом, сохраняя их порядок в истории Redmine. */
	async function list(id: number) {
		return (await history(id)).filter(isComment)
	}

	/**
	 * Добавляет заметку через обновление задачи и ищет ровно одну новую запись с тем же автором, текстом и приватностью.
	 *
	 * @param id - Номер задачи, в историю которой попадёт комментарий.
	 * @param options - При `private: true` проверяет доступность приватных заметок до отправки.
	 * @returns Подтверждённая запись истории с новым ID.
	 * @throws RedmineError со статусом 403, если нет права на приватные заметки. Публичной повторной отправки нет.
	 */
	async function add(id: number, text: string, options: { private?: boolean } = {}) {
		const value = notes(text)

		if (!options || typeof options !== 'object' || Array.isArray(options)) {
			throw new RedmineError(400, 'invalid_privacy')
		}

		const { private: isPrivate = false } = options

		if (typeof isPrivate !== 'boolean') {
			throw new RedmineError(400, 'invalid_privacy')
		}

		const previous = new Set((await history(id)).map(item => item.id))

		if (isPrivate && !(await issuePage(id)).canAddPrivate) {
			throw new RedmineError(403, 'private_notes_unavailable')
		}

		/** Передаёт текст и явный признак приватности в полях обновления задачи. */
		const write = () => http.write('PUT', 'issues/' + id + '.json', { issue: { notes: value, private_notes: isPrivate } })

		return confirmed(id, write, after => {
			const matches = after.filter(isComment).filter(item =>
				!previous.has(item.id) && item.user?.id === userId
				&& normalize(item.notes) === value && (item.private_notes ?? false) === isPrivate
			)

			return matches.length === 1 ? matches[0] : undefined
		})
	}

	/**
	 * Определяет доступные действия по форме задачи и кнопкам каждой записи на веб-странице.
	 *
	 * @returns Права на добавление заметок и карту `entries` с признаками правки и удаления по ID записи.
	 */
	async function permissions(id: number) {
		const { html, canAdd, canAddPrivate } = await issuePage(id)
		const entries = new Map<number, { canEdit: boolean; canDelete: boolean }>()
		const prefix = localUrl(http.base, 'journals/').pathname

		for (const change of html.querySelectorAll('.journal[id^=change-]')) {
			const key = parsePositiveId(change.id.slice('change-'.length))

			if (key !== undefined) {
				entries.set(key, journalActions(change, prefix + key))
			}
		}

		return { canAdd, canAddPrivate, entries }
	}

	/**
	 * Перед изменением сверяет запись с REST-историей задачи и проверяет нужную кнопку на веб-странице.
	 *
	 * @param original - Текст и приватность, которые пользователь видел при открытии формы, вместе с ID записи.
	 * @param action - Право, которое требуется для конкретной операции.
	 * @returns Текущая запись, проверенный путь и параметры AJAX-запроса с CSRF-токеном.
	 * @throws RedmineError при конфликте версий (409), отсутствии записи (404), права (403) или токена (502).
	 */
	async function prepare(id: number, original: Original, action: 'canEdit' | 'canDelete') {
		const path = 'journals/' + validId(original.id)
		const page = await issuePage(id)
		const route = localUrl(http.base, path).pathname
		const csrf = page.html.querySelector('meta[name=csrf-token]')?.getAttribute('content')
		const current = (await history(id)).find(item => item.id === original.id)

		if (!isComment(current)) {
			throw new RedmineError(404, 'comment_missing')
		}

		// Без ID автора до записи невозможно подтвердить, что после неё автор сохранился.
		if (!isPositiveId(current.user?.id)) {
			throw new RedmineError(502, 'invalid_response')
		}

		if (normalize(current.notes) !== notes(original.notes) || (current.private_notes ?? false) !== (original.private_notes ?? false)) {
			throw new RedmineError(409, 'comment_changed')
		}

		const change = page.html.querySelector('#change-' + original.id + '.journal')

		if (!change || !journalActions(change, route)[action]) {
			throw new RedmineError(403, 'comment_forbidden')
		}

		if (!csrf) {
			throw new RedmineError(502, 'missing_csrf')
		}

		return { current, path, route, web: { csrf, referer: 'issues/' + id, ajax: true } }
	}

	/**
	 * Изменяет текст через штатную форму Redmine. Если текст совпадает, возвращает текущую запись без отправки формы.
	 * После записи сверяет новый текст, автора, приватность и остальные изменения в журнале.
	 *
	 * @param id - Номер задачи, которой принадлежит комментарий.
	 * @param original - Исходная редакция комментария до пользовательской правки.
	 * @param text - Новый непустой текст. Для удаления используй `remove`.
	 * @returns Проверенная запись истории с тем же ID.
	 */
	async function edit(id: number, original: Original, text: string) {
		const value = notes(text)
		const { current, path, route, web } = await prepare(id, original, 'canEdit')

		if (normalize(current.notes) === value) {
			return current
		}

		const response = await http.request(path + '/edit', { web })
		const body = editFields(await readText(response), route, current, value)

		/** Отправляет заполненную форму как POST с переопределением метода на PUT и закрывает тело ответа. */
		async function write() {
			const result = await http.request(path, { web, method: 'POST', body })

			await discardBody(result)
		}

		return confirmed(id, write, after => {
			const item = after.find(entry => entry.id === current.id)

			if (isComment(item) && normalize(item.notes) === value && sameMetadata(current, item)) {
				return item
			}
		})
	}

	/**
	 * Очищает текст комментария штатным действием Redmine и проверяет историю после запроса.
	 * Запись может исчезнуть целиком, только если в ней не было других изменений.
	 *
	 * @param id - Номер задачи, в которой пользователь подтвердил удаление.
	 * @param original - Запись с исходным текстом и признаком приватности на момент подтверждения.
	 * @throws RedmineError с кодом `comment_unconfirmed`, если сохранность остальных изменений подтвердить нельзя.
	 */
	async function remove(id: number, original: Original) {
		const { current, path, web } = await prepare(id, original, 'canDelete')

		/** Повторяет действие кнопки удаления, передавая пустое значение `journal[notes]` в запросе PUT. */
		async function write() {
			const result = await http.request(path, { web, method: 'PUT', query: { 'journal[notes]': '' } })

			await discardBody(result)
		}

		await confirmed(id, write, after => {
			const item = after.find(entry => entry.id === current.id)

			if (!item) {
				return current.details?.length === 0 ? true : undefined
			}

			// Пропущенное поле notes не подтверждает, что Redmine очистил текст.
			if ((item.notes === '' || item.notes === null) && sameMetadata(current, item)) {
				return true
			}
		})
	}

	return { list, permissions, add, edit, remove }
}
