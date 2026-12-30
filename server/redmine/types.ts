import type { InferType } from 'yup'
import type * as responses from './responses.ts'

// ID проверяется отдельно при чтении ресурса и каждой строки списка.
type Identified = { id: number }

export type Detail = Identified & InferType<typeof responses.issue>
export type Project = Identified & InferType<typeof responses.project>
export type Membership = Identified & InferType<typeof responses.membership>
export type TimeEntry = Identified & InferType<typeof responses.timeEntry>

// Для POST достаточно ID. Схемы создания разрешают отсутствие остальных полей.
export type Created<K extends keyof typeof responses.created> = Identified & InferType<typeof responses.created[K]>

export type Issue = Pick<Detail, 'id' | 'subject' | 'project' | 'tracker' | 'status' | 'priority' | 'author' | 'updated_on' | 'due_date'>
export type LinkedIssue = InferType<typeof responses.child>
export type Journal = InferType<typeof responses.journal>
export type Change = InferType<typeof responses.change>
export type ChangeValue = Change['old_value']
export type Reference = Detail['author']
export type Named = InferType<typeof responses.dictionary>[number]

export interface Upload {
	token: string
	filename: string
	content_type: string
}

export interface IssueFields {
	project_id?: number
	subject?: string
	description?: string
	tracker_id?: number
	status_id?: number
	priority_id?: number
	assigned_to_id?: number | null
	category_id?: number | null
	fixed_version_id?: number | null
	parent_issue_id?: number | null
	start_date?: string | null
	due_date?: string | null
	done_ratio?: number
	estimated_hours?: number | null
	is_private?: boolean
	custom_fields?: { id: number; value: string | string[] }[]
	watcher_user_ids?: number[]
	uploads?: Upload[]
}

export type IssueFilters = Partial<Record<'issue_id' | 'project_id' | 'tracker_id' | 'status_id' | 'priority_id' | 'assigned_to_id' | 'author_id' | 'parent_id' | 'sort' | 'updated_on' | 'created_on', number | string>>
export type TimeFilters = Partial<Record<'issue_id' | 'project_id' | 'activity_id' | 'spent_on' | 'from' | 'to', number | string>>
export type TimeFields = { hours: number; spent_on?: string; activity_id?: number; comments?: string }
export type NewTimeEntry = TimeFields & ({ issue_id: number; project_id?: never } | { project_id: number; issue_id?: never })
export type RelationType = 'relates' | 'duplicates' | 'duplicated' | 'blocks' | 'blocked' | 'precedes' | 'follows' | 'copied_to' | 'copied_from'
