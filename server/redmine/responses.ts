import { array, boolean, mixed, number, object, string, type Schema } from 'yup'
import { isPositiveId } from '#shared/utils/id'
import { RedmineError } from './http.ts'

// Вложенные ссылки Redmine иногда содержат только имя или только номер.
const id = mixed(isPositiveId)
const text = string().nullable()
const named = object({ id: id.nullable(), name: text }).nullable().optional()
const textOrNumber = mixed((value): value is string | number => typeof value === 'string' || Number.isFinite(value))

type Scalar = string | number | boolean

const scalar = mixed((value): value is Scalar => typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)).nullable()

const linked = {
	subject: text, status: named, author: named, assigned_to: named, due_date: text,
	done_ratio: number().min(0).max(100).nullable()
}

export const child = object({ ...linked, id: id.nullable() })

export const change = object({
	property: text,
	name: textOrNumber.defined(),
	old_value: scalar,
	new_value: scalar
})

export const journal = object({
	id: id.defined(), user: named, created_on: text, notes: text,
	private_notes: boolean(), details: array(change)
})

const relation = object({ id: id.nullable(), issue_id: id.nullable(), issue_to_id: id.nullable(), relation_type: text })

const attachment = object({
	id: id.nullable(), filename: text, content_type: text, created_on: text,
	filesize: number().integer().min(0).nullable()
})

const customField = object({
	id: id.nullable(), name: text,
	value: mixed<Scalar | (Scalar | null)[]>().nullable().test(value =>
		Array.isArray(value) ? value.every(item => scalar.isType(item)) : scalar.isType(value)
	)
})

export const issue = object({
	...linked,
	subject: string().defined(),
	project: named, tracker: named, priority: named, category: named, fixed_version: named, parent: named,
	description: text, created_on: text, updated_on: text, start_date: text,
	is_private: boolean().nullable(), spent_hours: textOrNumber.nullable(), estimated_hours: textOrNumber.nullable(),
	watchers: array(named).nullable(),
	children: array(child.nullable()).nullable(),
	relations: array(relation.nullable()).nullable(),
	attachments: array(attachment.nullable()).nullable(),
	custom_fields: array(customField.nullable()).nullable(),
	journals: array(journal).test(items => !items || new Set(items.map(item => item?.id)).size === items.length)
})

export const project = object({ name: text, description: text, identifier: text })
export const dictionary = array(object({ id: id.defined(), name: text })).defined()
export const membership = object({ user: named, group: named, roles: dictionary })

export const timeEntry = object({
	user: object({ id: id.defined(), name: text }).defined(), spent_on: string().defined(), hours: textOrNumber.defined(),
	activity: named, comments: text, issue: named, project: named
})

const collectionItems = { issues: issue, projects: project, memberships: membership, time_entries: timeEntry }

export type Collection = keyof typeof collectionItems

// После POST Redmine может вернуть только ID. Остальные поля проверяем, если они пришли.
export const created = { issue: issue.partial(), time_entry: timeEntry.partial(), relation }

/** Для чтения заменяем только явный null. Отсутствующую тему и неверный тип отклонит схема. */
export function normalizeIssueSubject(issue: { id: number; subject?: string | null }) {
	if (issue.subject === null) {
		issue.subject = 'Задача #' + issue.id
	}
}

/** Проверяет запись списка до добавления в общий индекс по ID. */
export function checkedItem<T extends { id: number }>(collection: Collection, item: T) {
	if (!isPositiveId(item?.id)) {
		throw new RedmineError(502, 'invalid_page')
	}

	if (collection === 'issues') {
		normalizeIssueSubject(item)
	}

	return checked(item, collectionItems[collection])
}

/** Отключает преобразование типов и исключает из ошибки значения полей Redmine. */
export function checked<T>(value: T | undefined, schema: Schema): T {
	if (value === undefined || !schema.isValidSync(value, { strict: true })) {
		throw new RedmineError(502, 'invalid_response')
	}

	return value
}
