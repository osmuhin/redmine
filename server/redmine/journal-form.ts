import { parse, type HTMLElement } from 'node-html-parser'
import { RedmineError } from './http.ts'
import type { Journal } from './types.ts'

/** Приводит переводы строк CRLF и CR к LF для сравнения текста формы с REST-историей. */
export function normalize(text: string) {
	return text.replace(/\r\n?/g, '\n')
}

/** Учитывает блокировку через fieldset и режим чтения у текстового поля. */
export function isEnabled(field: HTMLElement | null | undefined): field is HTMLElement {
	return !!field && !field.hasAttribute('disabled') && !field.closest('fieldset[disabled]')
		&& !(field.localName === 'textarea' && field.hasAttribute('readonly'))
}

/**
 * Восстанавливает экранированные символы в HTML формы, которую Rails вставляет в вызов jQuery.
 * Разбирает строку без выполнения JavaScript из ответа.
 */
function formHtml(source: string) {
	const escapes: Record<string, string> = { n: '\n', r: '\r', t: '\t' }

	return source.replace(/\\(u[0-9a-fA-F]{4}|[\\/'"nrt$])/g, (_, key: string) => {
		if (key.startsWith('u')) {
			return String.fromCharCode(parseInt(key.slice(1), 16))
		}

		return escapes[key] ?? key
	})
}

/**
 * Проверяет ID, адрес, метод и поля формы редактирования, затем собирает тело запроса для Rails.
 * При сравнении текста учитывает дополнительный перевод строки в начале `textarea`.
 *
 * @param source - Ответ сервера с HTML формы или экранированной разметкой внутри JavaScript.
 * @param action - Ожидаемый путь к записи с учётом подкаталога установки Redmine.
 * @param current - Запись из REST для сверки исходного текста и приватности.
 * @param text - Новый текст комментария.
 * @throws RedmineError при неизвестной структуре формы (502) или изменении текста либо приватности (409).
 */
export function editFields(source: string, action: string, current: Journal, text: string) {
	const html = parse(source.trimStart().startsWith('<form') ? source : formHtml(source))
	const form = html.querySelector('form#journal-' + current.id + '-form')
	const field = form?.querySelector('textarea[name="journal[notes]"]')
	const checkbox = form?.querySelector('input[type=checkbox][name="journal[private_notes]"]')
	const method = form?.querySelector('input[name="_method"]')?.getAttribute('value')

	if (!form || form.getAttribute('action') !== action || form.getAttribute('method') !== 'post' || method !== 'put') {
		throw new RedmineError(502, 'unsupported_journal_form')
	}

	if (!isEnabled(field) || (checkbox && !isEnabled(checkbox))) {
		throw new RedmineError(502, 'unsupported_journal_form')
	}

	// В textarea Rails добавляет один начальный перевод строки.
	const initial = normalize(field.text)
	const expected = normalize(current.notes ?? '')

	if (initial !== expected && initial !== '\n' + expected) {
		throw new RedmineError(409, 'comment_changed')
	}

	if ((current.private_notes ?? false) !== (checkbox?.hasAttribute('checked') ?? false)) {
		throw new RedmineError(409, 'privacy_changed')
	}

	const body = new URLSearchParams({ _method: method, 'journal[notes]': text })

	if (checkbox) {
		body.set('journal[private_notes]', current.private_notes ? '1' : '0')
	}

	return body
}

/**
 * Определяет права на правку и удаление по кнопкам внутри блока нужной записи.
 * Сверяет путь и HTTP-метод. Для удаления дополнительно проверяет параметр с пустым текстом заметки.
 */
export function journalActions(change: HTMLElement, path: string) {
	const controls = change.querySelector(':scope > div > .contextual')
	const edit = controls?.querySelector('a.icon-edit[data-remote=true][data-method=get]')
	const remove = controls?.querySelector('a.icon-del[data-remote=true][data-method=put]')
	const href = remove?.getAttribute('href') ?? ''
	const [target, query] = href.split('?')

	return {
		canEdit: edit?.getAttribute('href') === path + '/edit',
		canDelete: target === path && new URLSearchParams(query).toString() === 'journal%5Bnotes%5D='
	}
}
