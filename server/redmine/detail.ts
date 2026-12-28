import type { IssueDetails, IssueJournal, IssueLink } from '#shared/types/issue'
import { redmineJson, type Access } from './client'
import { issuePreview, type Issue } from './preview'

type Named = { id: number; name: string }
type Change = { property: string; name: string | number; old_value?: string | null; new_value?: string | null }
type Relation = { issue_id: number; issue_to_id: number; relation_type: string }
type LinkedIssue = Issue & { assigned_to?: Named; done_ratio?: number }

interface Detail extends LinkedIssue {
	description?: string
	created_on?: string
	start_date?: string
	spent_hours?: number | string
	estimated_hours?: number | string
	is_private?: boolean
	parent?: { id: number }
	category?: Named
	fixed_version?: Named
	watchers?: Named[]
	custom_fields?: (Named & { value: string | string[] | null })[]
	attachments?: { id: number; filename: string; filesize: number; created_on?: string }[]
	children?: LinkedIssue[]
	relations?: Relation[]
	journals?: { id: number; created_on?: string; user?: Named; notes?: string; private_notes?: boolean; details?: Change[] }[]
}

export async function fetchIssue(access: Access, id: number, include: string) {
	const data = await redmineJson<{ issue: Detail }>(access, 'issues/' + id + '.json', { include })

	if (data?.issue?.id !== id || typeof data.issue.subject !== 'string') throw createError({ statusCode: 502 })

	return data.issue
}

const relations = new Map([
	['relates', ['Связана с', 'Связана с']],
	['blocks', ['Блокирует', 'Блокируется задачей']],
	['precedes', ['Предшествует', 'Следует за']],
	['duplicates', ['Дублирует', 'Дублируется задачей']],
	['copied_to', ['Скопирована в', 'Скопирована из']]
])

async function links(access: Access, issue: Detail) {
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
		const query = { issue_id: batch.join(','), status_id: '*', limit: '100' }
		const result = await redmineJson<{ issues: LinkedIssue[] }>(access, 'issues.json', query, signal).catch(() => null)

		if (!Array.isArray(result?.issues)) break

		for (const item of result.issues) {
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

async function history(access: Access, issue: Detail): Promise<IssueJournal[]> {
	const journals = issue.journals ?? []
	const fields = new Set(journals.flatMap(item => item.details?.map(change => change.name) ?? []))
	const people = [issue.author, issue.assigned_to, ...(issue.watchers ?? []), ...journals.map(j => j.user)]

	async function names(field: string, path: string, key: string) {
		if (!fields.has(field)) return []

		const result = await redmineJson<Record<string, Named[]>>(access, path, {}, AbortSignal.timeout(5000)).catch(() => null)

		return Array.isArray(result?.[key]) ? result[key] : []
	}

	const [statuses, priorities] = await Promise.all([
		names('status_id', 'issue_statuses.json', 'issue_statuses'),
		names('priority_id', 'enumerations/issue_priorities.json', 'issue_priorities')
	])

	function describe(change: Change) {
		const field = String(change.name)
		const custom = issue.custom_fields?.find(item => String(item.id) === field)
		let label = attributes.get(field) ?? field

		if (change.property === 'cf') label = custom?.name ?? 'Поле #' + field
		if (change.property === 'attachment') label = 'Файл'
		if (change.property === 'relation') label = 'Связь'

		function format(value: string | null | undefined) {
			if (value == null || value === '') return '—'
			if (field === 'done_ratio') return value + '%'
			if (field === 'is_private') return value === '1' ? 'Да' : 'Нет'

			const options = field === 'status_id' ? statuses : field === 'priority_id' ? priorities : field === 'assigned_to_id' ? people : []

			return options.find(item => item?.id === Number(value))?.name ?? (field.endsWith('_id') ? '#' + value : String(value))
		}

		return { label, from: format(change.old_value), to: format(change.new_value) }
	}

	return journals.map(item => ({
		id: item.id,
		author: item.user?.name ?? '—',
		date: item.created_on ?? null,
		notes: item.notes ?? '',
		private: !!item.private_notes,
		changes: (item.details ?? []).map(describe)
	})).sort((a, b) => b.id - a.id)
}

function hours(value: string | number | undefined) {
	return value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null
}

export async function issueDetails(access: Access, id: number): Promise<IssueDetails> {
	const issue = await fetchIssue(access, id, 'journals,attachments,relations,children,watchers')
	const projectId = issue.project?.id

	const [project, linked, journals] = await Promise.all([
		projectId ? redmineJson<{ project: { id: number; description?: string } }>(access, 'projects/' + projectId + '.json', {}, AbortSignal.timeout(5000)).catch(() => null) : null,
		links(access, issue),
		history(access, issue)
	])

	return {
		...issuePreview(issue),
		...linked,
		description: issue.description ?? '',
		projectDescription: project && project.project?.id === projectId ? project.project.description ?? '' : '',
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
