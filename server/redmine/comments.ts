import { isDeepStrictEqual } from 'node:util'
import { parse } from 'node-html-parser'
import { editFields, journalActions, normalize } from './journal-form.ts'
import { discardBody, RedmineError, validId, type Transport } from './transport.ts'
import type { Detail, Journal } from './types.ts'

type Comment = Journal & { notes: string }
type Original = Pick<Comment, 'id' | 'notes' | 'private_notes'>

function isComment(item: Journal | undefined): item is Comment {
	return typeof item?.notes === 'string' && !!item.notes.trim()
}

function sameMetadata(before: Journal, after: Journal) {
	return before.user?.id === after.user?.id
		&& (before.private_notes ?? false) === (after.private_notes ?? false)
		&& isDeepStrictEqual(before.details, after.details)
}

function notes(value: string) {
	if (typeof value !== 'string' || !value.trim()) {
		throw new RedmineError(400, 'empty_comment')
	}

	return normalize(value)
}

export function commentClient(http: Transport, userId: number, getIssue: (id: number, include: string) => Promise<Detail>) {
	async function history(id: number) {
		const { journals } = await getIssue(validId(id), 'journals')

		if (!journals) {
			throw new RedmineError(502, 'missing_history')
		}

		return journals
	}

	async function issuePage(id: number) {
		const path = 'issues/' + validId(id)
		const response = await http.request(path, { web: {} })
		const html = parse(await response.text())
		const profile = html.querySelector('#loggedas a[href]')?.getAttribute('href')

		if (!profile) {
			throw new RedmineError(401, 'web_session_expired')
		}

		if (http.local(profile).pathname !== http.local('users/' + userId).pathname) {
			throw new RedmineError(403, 'wrong_account')
		}

		const form = html.querySelector('form#issue-form')
		const privateField = form?.querySelector('input[type=checkbox][name="issue[private_notes]"]')
		const canAdd = !!form?.querySelector('textarea[name="issue[notes]"]:not([disabled])') && form.getAttribute('action') === http.local(path).pathname

		return { html, canAdd, canAddPrivate: canAdd && !!privateField && !privateField.hasAttribute('disabled') }
	}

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

	async function list(id: number) {
		return (await history(id)).filter(isComment)
	}

	async function add(id: number, text: string, options: { private?: boolean } = {}) {
		const value = notes(text)
		const isPrivate = options.private ?? false

		if (typeof isPrivate !== 'boolean') {
			throw new RedmineError(400, 'invalid_privacy')
		}

		const previous = new Set((await history(id)).map(item => item.id))

		if (isPrivate && !(await issuePage(id)).canAddPrivate) {
			throw new RedmineError(403, 'private_notes_unavailable')
		}

		const write = () => http.write('PUT', 'issues/' + id + '.json', { issue: { notes: value, private_notes: isPrivate } })

		return confirmed(id, write, after => {
			const matches = after.filter(isComment).filter(item =>
				!previous.has(item.id) && item.user?.id === userId
				&& normalize(item.notes) === value && (item.private_notes ?? false) === isPrivate
			)

			return matches.length === 1 ? matches[0] : undefined
		})
	}

	async function permissions(id: number) {
		const { html, canAdd, canAddPrivate } = await issuePage(id)
		const entries = new Map<number, { canEdit: boolean; canDelete: boolean }>()
		const prefix = http.local('journals/').pathname

		for (const change of html.querySelectorAll('.journal[id^=change-]')) {
			const key = Number(change.id.slice('change-'.length))

			if (Number.isSafeInteger(key) && key > 0 && change.id === 'change-' + key) {
				entries.set(key, journalActions(change, prefix + key))
			}
		}

		return { canAdd, canAddPrivate, entries }
	}

	async function prepare(id: number, original: Original, action: 'canEdit' | 'canDelete') {
		const path = 'journals/' + validId(original.id)
		const page = await issuePage(id)
		const route = http.local(path).pathname
		const csrf = page.html.querySelector('meta[name=csrf-token]')?.getAttribute('content')
		const current = (await history(id)).find(item => item.id === original.id)

		if (!isComment(current)) {
			throw new RedmineError(404, 'comment_missing')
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

	async function edit(id: number, original: Original, text: string) {
		const value = notes(text)
		const { current, path, route, web } = await prepare(id, original, 'canEdit')

		if (normalize(current.notes) === value) {
			return current
		}

		const response = await http.request(path + '/edit', { web })
		const body = editFields(await response.text(), route, current, value)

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

	async function remove(id: number, original: Original) {
		const { current, path, web } = await prepare(id, original, 'canDelete')

		async function write() {
			const result = await http.request(path, { web, method: 'PUT', query: { 'journal[notes]': '' } })

			await discardBody(result)
		}

		await confirmed(id, write, after => {
			const item = after.find(entry => entry.id === current.id)

			if (!item) {
				return current.details?.length === 0 ? true : undefined
			}

			if (!item.notes && sameMetadata(current, item)) {
				return true
			}
		})
	}

	return { list, permissions, add, edit, remove }
}
