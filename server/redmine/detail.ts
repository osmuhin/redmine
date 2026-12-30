import type { IssueDetails, IssueJournal, IssueLink } from '#shared/types/issue'
import type { RedmineClient } from './client'
import type { Change, Detail, LinkedIssue, Named } from './types'
import { issuePreview } from './preview'

const relations = new Map([
	['relates', ['Связана с', 'Связана с']],
	['blocks', ['Блокирует', 'Блокируется задачей']],
	['precedes', ['Предшествует', 'Следует за']],
	['duplicates', ['Дублирует', 'Дублируется задачей']],
	['copied_to', ['Скопирована в', 'Скопирована из']]
])

async function links(client: RedmineClient, issue: Detail) {
	const children = issue.children ?? []

	const related = (issue.relations ?? []).map(item => {
		const direct = item.issue_id === issue.id

		return {
			id: direct ? item.issue_to_id : item.issue_id,
			relation: relations.get(item.relation_type)?.[direct ? 0 : 1] ?? item.relation_type
		}
	})

	const ids = Array.from(new Set([...children, ...related].map(item => item.id)))
	const details = new Map<number, LinkedIssue>()
	const signal = AbortSignal.timeout(6000)

	// В relations есть только номера, а в children может не быть срока и исполнителя.
	for (let start = 0; start < ids.length && !signal.aborted; start += 100) {
		const batch = ids.slice(start, start + 100)
		const query = { issue_id: batch.join(','), status_id: '*' }
		const result = await client.issues.list(query, signal).catch(() => null)

		if (!result) break

		for (const item of result) {
			if (batch.includes(item.id)) details.set(item.id, item)
		}
	}

	function link(id: number, fallback?: LinkedIssue, relation?: string): IssueLink {
		const task = details.get(id) ?? fallback

		return {
			id,
			title: task?.subject || 'Задача #' + id,
			status: task?.status?.name ?? '—',
			person: (relation ? task?.author : task?.assigned_to)?.name ?? '—',
			dueDate: task?.due_date ?? null,
			progress: task?.done_ratio ?? null,
			relation
		}
	}

	return {
		children: children.map(child => link(child.id, child)),
		related: related.map(item => link(item.id, undefined, item.relation))
	}
}

const attributes = new Map([
	['status_id', 'Статус'], ['priority_id', 'Приоритет'], ['assigned_to_id', 'Назначена'],
	['subject', 'Тема'], ['description', 'Описание'], ['done_ratio', 'Готовность'],
	['estimated_hours', 'Оценка'], ['start_date', 'Начало'], ['due_date', 'Срок завершения'],
	['parent_id', 'Родительская задача'], ['tracker_id', 'Трекер'], ['project_id', 'Проект'],
	['category_id', 'Категория'], ['fixed_version_id', 'Версия'], ['is_private', 'Приватная задача']
])

function indexNames(items: ({ id?: number; name: string } | undefined)[]) {
	const index = new Map<number, string>()

	for (const item of items) {
		if (item?.id !== undefined && !index.has(item.id)) {
			index.set(item.id, item.name)
		}
	}

	return index
}

async function history(client: RedmineClient, issue: Detail): Promise<IssueJournal[]> {
	const journals = issue.journals ?? []
	const fields = new Set(journals.flatMap(item => item.details?.map(change => change.name) ?? []))
	const people = [issue.author, issue.assigned_to, ...(issue.watchers ?? []), ...journals.map(j => j.user)]

	function names(field: string, fetch: (signal: AbortSignal) => Promise<Named[]>) {
		return fields.has(field) ? fetch(AbortSignal.timeout(5000)).catch(() => []) : []
	}

	const [statuses, priorities] = await Promise.all([
		names('status_id', client.dictionaries.statuses),
		names('priority_id', client.dictionaries.priorities)
	])

	const dictionaries = new Map([
		['status_id', indexNames(statuses)],
		['priority_id', indexNames(priorities)],
		['assigned_to_id', indexNames(people)]
	])

	const customFields = indexNames(issue.custom_fields ?? [])

	function describe(change: Change) {
		const field = String(change.name)
		let label = attributes.get(field) ?? field

		if (change.property === 'cf') label = customFields.get(Number(field)) ?? 'Поле #' + field

		if (change.property === 'attachment') label = 'Файл'
		if (change.property === 'relation') label = 'Связь'

		function format(value: string | null | undefined) {
			if (value == null || value === '') return '—'
			if (field === 'done_ratio') return value + '%'
			if (field === 'is_private') return value === '1' ? 'Да' : 'Нет'

			return dictionaries.get(field)?.get(Number(value)) ?? (field.endsWith('_id') ? '#' + value : String(value))
		}

		return { label, from: format(change.old_value), to: format(change.new_value) }
	}

	return journals.map(item => ({
		id: item.id,
		author: item.user?.name ?? '—',
		date: item.created_on ?? null,
		notes: item.notes ?? '',
		private: item.private_notes ?? false,
		changes: (item.details ?? []).map(describe)
	})).sort((a, b) => b.id - a.id)
}

function hours(value: string | number | undefined) {
	return value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null
}

export async function issueDetails(client: RedmineClient, id: number): Promise<IssueDetails> {
	const issue = await client.issues.get(id)
	const projectId = issue.project?.id

	const [project, linked, journals] = await Promise.all([
		projectId ? client.projects.get(projectId, AbortSignal.timeout(5000)).catch(() => null) : null,
		links(client, issue),
		history(client, issue)
	])

	return {
		...issuePreview(issue),
		...linked,
		description: issue.description ?? '',
		projectDescription: project?.description ?? '',
		assignee: issue.assigned_to?.name ?? null,
		priority: issue.priority?.name ?? null,
		category: issue.category?.name ?? null,
		version: issue.fixed_version?.name ?? null,
		parentId: issue.parent?.id ?? null,
		private: !!issue.is_private,
		createdOn: issue.created_on ?? null,
		startDate: issue.start_date ?? null,
		progress: issue.done_ratio ?? null,
		spentHours: hours(issue.spent_hours),
		estimatedHours: hours(issue.estimated_hours),
		watchers: (issue.watchers ?? []).map(user => user.name),
		customFields: (issue.custom_fields ?? []).map(({ name, value }) => ({ name, value: Array.isArray(value) ? value.join(', ') : String(value ?? '') })),
		attachments: (issue.attachments ?? []).map(file => ({ id: file.id, name: file.filename, size: file.filesize, date: file.created_on ?? null })),
		journals
	}
}
