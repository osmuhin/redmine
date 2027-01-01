import { isPositiveId } from '#shared/utils/id'
import type { IssueDetails, IssueJournal, IssueLink } from '#shared/types/issue'
import type { RedmineClient } from './client'
import type { Change, ChangeValue, Detail, LinkedIssue, Named, Reference } from './types'
import { issuePreview } from './preview.ts'

const relations = new Map([
	['relates', ['Связана с', 'Связана с']],
	['blocks', ['Блокирует', 'Блокируется задачей']],
	['precedes', ['Предшествует', 'Следует за']],
	['duplicates', ['Дублирует', 'Дублируется задачей']],
	['copied_to', ['Скопирована в', 'Скопирована из']]
])

/**
 * Собирает подзадачи и связи с учётом направления каждой связи.
 * Запрашивает сведения по группам до 100 уникальных ID. При сбое использует уже полученные данные.
 */
async function links(client: RedmineClient, issue: Detail) {
	const children = (issue.children ?? []).flatMap(child => child?.id ? [{ id: child.id, fallback: child }] : [])

	const related = (issue.relations ?? []).flatMap(item => {
		if (!item?.issue_id || !item.issue_to_id || (item.issue_id !== issue.id && item.issue_to_id !== issue.id)) {
			return []
		}

		const direct = item.issue_id === issue.id
		const type = item.relation_type ?? '—'

		return [{
			id: direct ? item.issue_to_id : item.issue_id,
			relation: relations.get(type)?.[direct ? 0 : 1] ?? type
		}]
	})

	const ids = Array.from(new Set([...children, ...related].map(item => item.id)))
	const details = new Map<number, LinkedIssue>()
	const signal = AbortSignal.timeout(6000)

	// В relations есть только номера, а в children может не быть срока и исполнителя.
	for (let start = 0; start < ids.length && !signal.aborted; start += 100) {
		const batch = ids.slice(start, start + 100)
		const query = { issue_id: batch.join(','), status_id: '*' }
		const result = await client.issues.list(query, signal).catch(() => null)

		if (!result) {
			break
		}

		for (const item of result) {
			if (batch.includes(item.id)) {
				details.set(item.id, item)
			}
		}
	}

	/**
	 * Преобразует задачу в строку таблицы. Для связи показывает автора, для подзадачи — исполнителя.
	 * Если заголовок недоступен, подставляет номер задачи.
	 */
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
		children: children.map(child => link(child.id, child.fallback)),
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

const privacyLabels = new Map([
	['1', 'Да'], ['true', 'Да'],
	['0', 'Нет'], ['false', 'Нет']
])

/** Индексирует названия по ID. При совпадении ID сохраняет имя из первого источника. */
function indexNames(items: Reference[]) {
	const index = new Map<number, string>()

	for (const item of items) {
		if (item?.id != null && item.name != null && !index.has(item.id)) {
			index.set(item.id, item.name)
		}
	}

	return index
}

/**
 * Преобразует историю Redmine в комментарии и изменения полей, начиная с наибольшего ID записи.
 * Загружает справочники только для тех полей, которые менялись в этой задаче.
 */
async function history(client: RedmineClient, issue: Detail): Promise<IssueJournal[]> {
	const journals = issue.journals ?? []
	const fields = new Set(journals.flatMap(item => item.details?.map(change => change.name) ?? []))
	const people = [issue.author, issue.assigned_to, ...(issue.watchers ?? []), ...journals.map(j => j.user)]

	/** При наличии поля в истории запрашивает справочник с лимитом в пять секунд. При сбое возвращает пустой список. */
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

	/** Определяет подпись изменения по типу свойства и подготавливает прежнее и новое значения для карточки. */
	function describe(change: Change): IssueJournal['changes'][number] {
		const field = String(change.name)
		let label = attributes.get(field) ?? field

		if (change.property === 'cf') {
			label = customFields.get(Number(field)) ?? 'Поле #' + field
		}

		if (change.property === 'attachment') {
			label = 'Файл'
		}

		if (change.property === 'relation') {
			label = 'Связь'
		}

		/** Форматирует процент, признак приватности или ссылку по ID. При отсутствии названия сохраняет номер. */
		function format(value: ChangeValue) {
			if (value == null || value === '') {
				return '—'
			}

			if (field === 'done_ratio') {
				return value + '%'
			}

			if (field === 'is_private') {
				const flag = String(value)

				return privacyLabels.get(flag) ?? flag
			}

			return dictionaries.get(field)?.get(Number(value)) ?? (field.endsWith('_id') ? '#' + value : String(value))
		}

		const values = { label, from: format(change.old_value), to: format(change.new_value) }

		if ((!change.property || change.property === 'attr') && (field === 'status_id' || field === 'assigned_to_id' || field === 'estimated_hours')) {
			return { ...values, field }
		}

		return values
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

/** Преобразует конечное число или строку с часами в число. Для пустого или некорректного значения возвращает `null`. */
function hours(value: string | number | null | undefined) {
	return value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null
}

/**
 * Собирает данные карточки из доступной пользователю задачи.
 * Параллельно запрашивает описание проекта, сведения о связях и названия полей истории.
 *
 * @returns Поля для отображения в обёртке, включая метаданные вложений без прямых адресов скачивания.
 */
export async function issueDetails(client: RedmineClient, id: number): Promise<IssueDetails> {
	const issue = await client.issues.get(id, undefined, 'display')
	const projectId = issue.project?.id

	const [project, linked, journals] = await Promise.all([
		projectId ? client.projects.get(projectId, AbortSignal.timeout(5000)).catch(() => null) : null,
		links(client, issue),
		history(client, issue)
	])

	return {
		...issuePreview(issue),
		statusId: issue.status?.id ?? null,
		...linked,
		description: issue.description ?? '',
		projectDescription: project?.description ?? '',
		authorId: issue.author?.id ?? null,
		assigneeId: issue.assigned_to?.id ?? null,
		participantIds: participantIds(issue),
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
		watchers: (issue.watchers ?? []).flatMap(user => user?.name ? [user.name] : []),
		customFields: (issue.custom_fields ?? []).filter(field => field != null).map(({ id, name, value }) => ({
			name: name ?? (id ? 'Поле #' + id : 'Поле'),
			value: Array.isArray(value) ? value.filter(item => item != null).join(', ') : String(value ?? '')
		})),
		attachments: (issue.attachments ?? []).flatMap(file => file?.id && file.filename ? [{
			id: file.id, name: file.filename, size: file.filesize ?? null, date: file.created_on ?? null
		}] : []),
		journals
	}
}

/** Учитываем авторов записей и исполнителей из доступной истории задачи. */
function participantIds(issue: Detail) {
	const ids = new Set<number>()

	if (issue.assigned_to?.id) ids.add(issue.assigned_to.id)

	for (const entry of issue.journals ?? []) {
		if (entry.user?.id) ids.add(entry.user.id)

		for (const change of entry.details ?? []) {
			if (change.property !== 'attr' || change.name !== 'assigned_to_id') continue

			for (const value of [change.old_value, change.new_value]) {
				if (isPositiveId(Number(value))) ids.add(Number(value))
			}
		}
	}

	return [...ids]
}
