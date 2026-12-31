import { parse, type HTMLElement } from 'node-html-parser'
import { parsePositiveId } from '#shared/utils/id'
import { localUrl, readText, RedmineError } from './http.ts'
import { validId, type Transport } from './transport.ts'
import { getWebUserId } from './user.ts'

/** Проверяет владельца веб-сессии и адрес формы до чтения доступных действий. */
export async function issueForm(http: Transport, userId: number, id: number) {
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

	return { html, form: form?.getAttribute('action') === localUrl(http.base, path).pathname ? form : null }
}

function fieldOptions(form: HTMLElement | null, name: 'status_id' | 'assigned_to_id') {
	const method = form?.querySelector('input[name="_method"]')?.getAttribute('value')

	if (form?.getAttribute('method') !== 'post' || (method !== 'patch' && method !== 'put')) return []

	const field = form.querySelector(`select[name="issue[${name}]"]`)

	return field && !field.closest('[disabled]') ? field.querySelectorAll('option') : []
}

/** В этой установке REST не возвращает allowed_statuses. Берём переходы из формы конкретной задачи. */
export function issueStatuses(form: HTMLElement | null) {
	const options = fieldOptions(form, 'status_id')
	const items: { id: number; label: string }[] = []
	let currentId: number | null = null

	for (const option of options) {
		const value = parsePositiveId(option.getAttribute('value'))
		const label = option.text.trim()

		if (!value || !label || option.closest('[disabled]')) continue

		if (option.hasAttribute('selected')) {
			if (currentId !== null) throw new RedmineError(502, 'ambiguous_status')

			currentId = value
		}

		items.push({ id: value, label })
	}

	return { currentId, items }
}

/** Redmine может дважды вернуть один ID — быстрый вариант «Я» и полное имя. */
export function issueAssignees(form: HTMLElement | null) {
	const options = fieldOptions(form, 'assigned_to_id')
	const names = new Map<number, string>()
	let currentId: number | null | undefined

	for (const option of options) {
		const raw = option.getAttribute('value')
		const value = raw === '' ? null : parsePositiveId(raw)

		if (option.hasAttribute('selected')) {
			if (value === undefined || (currentId !== undefined && currentId !== value)) {
				throw new RedmineError(502, 'ambiguous_assignee')
			}

			currentId = value
		}

		const label = option.text.trim()

		if (value && label && !option.closest('[disabled]')) names.set(value, label)
	}

	return { currentId: currentId ?? null, items: Array.from(names, ([id, label]) => ({ id, label })) }
}
