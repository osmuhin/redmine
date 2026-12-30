import type { Issue } from './preview.ts'

export type Named = { id: number; name: string }
export type Change = { property: string; name: string | number; old_value?: string | null; new_value?: string | null }
export type Relation = { id: number; issue_id: number; issue_to_id: number; relation_type: string }
export type LinkedIssue = Issue & { assigned_to?: Named; done_ratio?: number }

export interface Detail extends LinkedIssue {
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
	attachments?: { id: number; filename: string; filesize: number; content_type?: string; created_on?: string }[]
	children?: LinkedIssue[]
	relations?: Relation[]
	journals?: Journal[]
}

export interface Journal {
	id: number
	created_on?: string
	user?: Named
	notes?: string | null
	private_notes?: boolean
	details?: Change[]
}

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
export type TimeEntry = { id: number; user: Named; spent_on: string; hours: number | string; activity?: Named; comments?: string; issue?: { id: number }; project?: Named }
export type Project = Named & { description?: string; identifier?: string }
export type Membership = { id: number; user?: Named; group?: Named; roles: Named[] }
export type RelationType = 'relates' | 'duplicates' | 'duplicated' | 'blocks' | 'blocked' | 'precedes' | 'follows' | 'copied_to' | 'copied_from'
