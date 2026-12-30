import { commentClient } from './comments.ts'
import { discardBody, isHtml, RedmineError, transport, validId, type Access } from './transport.ts'
import type { Detail, IssueFields, IssueFilters, Membership, Named, NewTimeEntry, Project, Relation, RelationType, TimeEntry, TimeFields, TimeFilters, Upload } from './types.ts'

function resource<T extends { id: number }>(item: T | undefined, id?: number) {
	if (!item || !Number.isSafeInteger(item.id) || item.id < 1 || (id !== undefined && item.id !== id)) {
		throw new RedmineError(502, 'invalid_response')
	}

	return item
}

function validateJournals(journals: Detail['journals']) {
	if (journals === undefined) {
		return
	}

	if (!Array.isArray(journals)) {
		throw new RedmineError(502, 'invalid_response')
	}

	const ids = new Set<number>()

	for (const journal of journals) {
		const { id, notes, private_notes, details } = resource(journal)

		if (ids.has(id) || (notes !== undefined && typeof notes !== 'string')) {
			throw new RedmineError(502, 'invalid_response')
		}

		if (private_notes !== undefined && typeof private_notes !== 'boolean') {
			throw new RedmineError(502, 'invalid_response')
		}

		ids.add(id)

		if (details === undefined) {
			continue
		}

		if (!Array.isArray(details) || details.some(change => typeof change?.name !== 'string' && typeof change?.name !== 'number')) {
			throw new RedmineError(502, 'invalid_response')
		}
	}
}

function filename(name: string, status = 400) {
	if (!name || name === '.' || name === '..' || /[/\\\r\n]/.test(name)) {
		throw new RedmineError(status, 'invalid_filename')
	}

	return encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))
}

export function createRedmineClient(access: Access) {
	const http = transport(access)

	async function currentUser() {
		const data = await http.json<{ user: { id: number; login: string; firstname: string; lastname: string } }>('users/current.json')
		const { id, login, firstname, lastname } = resource(data?.user)

		if (id !== access.userId) {
			throw new RedmineError(403, 'wrong_account')
		}

		return { id, login, firstname, lastname }
	}

	async function create<T extends { id: number }>(path: string, key: string, body: object) {
		const data = await http.json<Record<string, T>>(path, { method: 'POST', contentType: 'application/json', body: JSON.stringify({ [key]: body }) })

		return resource(data?.[key])
	}

	async function dictionary(key: string, path = key, signal?: AbortSignal) {
		const data = await http.json<Record<string, Named[]>>(path + '.json', { signal })

		if (!Array.isArray(data?.[key])) {
			throw new RedmineError(502, 'invalid_response')
		}

		return data[key]
	}

	const issues = {
		list: (filters: IssueFilters = {}, signal?: AbortSignal) => http.list<Detail>('issues', filters, 'issues.json', signal),
		async get(id: number, include = 'journals,attachments,relations,children,watchers') {
			const data = await http.json<{ issue: Detail }>('issues/' + validId(id) + '.json', { query: { include } })
			const issue = resource(data?.issue, id)

			if (typeof issue.subject !== 'string') {
				throw new RedmineError(502, 'invalid_response')
			}

			validateJournals(issue.journals)

			return issue
		},
		create: (fields: IssueFields & { project_id: number; subject: string }) => create<Detail>('issues.json', 'issue', fields),
		update: (id: number, fields: IssueFields) => http.write('PUT', 'issues/' + validId(id) + '.json', { issue: fields }),
		remove: (id: number) => http.write('DELETE', 'issues/' + validId(id) + '.json')
	}

	const files = {
		async upload(name: string, bytes: Uint8Array<ArrayBuffer>, contentType = 'application/octet-stream'): Promise<Upload> {
			filename(name)

			const data = await http.json<{ upload: { token: string } }>('uploads.json', {
				method: 'POST', query: { filename: name }, body: bytes, contentType: 'application/octet-stream', signal: AbortSignal.timeout(120000)
			})

			if (!data?.upload?.token) {
				throw new RedmineError(502, 'invalid_response')
			}

			return { token: data.upload.token, filename: name, content_type: contentType }
		},
		attach: (id: number, uploads: Upload[]) => issues.update(id, { uploads }),
		async download(id: number, fileId: number) {
			validId(fileId)

			const issue = await issues.get(id, 'attachments')
			const file = issue.attachments?.find(item => item.id === fileId)

			if (!file) {
				throw new RedmineError(404)
			}

			// Не используем content_url из данных задачи для запроса с авторизацией.
			const encodedName = filename(file.filename, 502)
			const path = 'attachments/download/' + file.id + '/' + encodedName
			const response = await http.request(path, { signal: AbortSignal.timeout(120000) })

			if (!response.body || (isHtml(response.headers.get('content-type')) && !isHtml(file.content_type))) {
				await discardBody(response)

				throw new RedmineError(502, 'invalid_response')
			}

			return { name: file.filename, encodedName, stream: response.body }
		}
	}

	const timeEntries = {
		list: (filters: TimeFilters = {}) => http.list<TimeEntry>('time_entries', { ...filters, user_id: access.userId }),
		async get(id: number) {
			const data = await http.json<{ time_entry: TimeEntry }>('time_entries/' + validId(id) + '.json')

			return resource(data?.time_entry, id)
		},
		create: (fields: NewTimeEntry) => create<TimeEntry>('time_entries.json', 'time_entry', fields),
		update: (id: number, fields: Partial<TimeFields>) => http.write('PUT', 'time_entries/' + validId(id) + '.json', { time_entry: fields }),
		remove: (id: number) => http.write('DELETE', 'time_entries/' + validId(id) + '.json')
	}

	const projects = {
		list: () => http.list<Project>('projects', {}),
		async get(id: number, signal?: AbortSignal) {
			const data = await http.json<{ project: Project }>('projects/' + validId(id) + '.json', { signal })

			return resource(data?.project, id)
		},
		members: (id: number) => http.list<Membership>('memberships', {}, 'projects/' + validId(id) + '/memberships.json'),
		versions: (id: number) => dictionary('versions', 'projects/' + validId(id) + '/versions'),
		categories: (id: number) => dictionary('issue_categories', 'projects/' + validId(id) + '/issue_categories')
	}

	const dictionaries = {
		statuses: (signal?: AbortSignal) => dictionary('issue_statuses', 'issue_statuses', signal),
		priorities: (signal?: AbortSignal) => dictionary('issue_priorities', 'enumerations/issue_priorities', signal),
		activities: () => dictionary('time_entry_activities', 'enumerations/time_entry_activities'),
		trackers: () => dictionary('trackers')
	}

	const relations = {
		add: (id: number, target: number, type: RelationType, delay?: number) => create<Relation>('issues/' + validId(id) + '/relations.json', 'relation', {
			issue_to_id: validId(target), relation_type: type, delay
		}),
		remove: (id: number) => http.write('DELETE', 'relations/' + validId(id) + '.json')
	}

	const watchers = {
		add: (id: number, userId: number) => http.write('POST', 'issues/' + validId(id) + '/watchers.json', { user_id: validId(userId) }),
		remove: (id: number, userId: number) => http.write('DELETE', 'issues/' + validId(id) + '/watchers/' + validId(userId) + '.json')
	}

	const comments = commentClient(http, access.userId, issues.get)

	return { userId: access.userId, currentUser, comments, issues, files, timeEntries, projects, dictionaries, relations, watchers }
}

export type RedmineClient = ReturnType<typeof createRedmineClient>
