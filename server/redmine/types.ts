// У вложенной ссылки может быть только имя или только ID. В справочниках ID обязателен.
export type Reference = { id?: number | null; name?: string | null } | null
export type Named = Reference & { id: number }

export interface Issue {
	id: number
	subject: string
	project?: Reference
	tracker?: Reference
	status?: Reference
	priority?: Reference
	author?: Reference
	updated_on?: string | null
	due_date?: string | null
}

export type ChangeValue = string | number | boolean | null
export type Change = { property: string; name: string | number; old_value?: ChangeValue; new_value?: ChangeValue }
export type Relation = { id: number; issue_id: number; issue_to_id: number; relation_type: string }
export type LinkedIssue = Issue & { assigned_to?: Reference; done_ratio?: number | null }

export interface Detail extends LinkedIssue {
	description?: string
	created_on?: string
	start_date?: string
	spent_hours?: number | string
	estimated_hours?: number | string
	is_private?: boolean
	parent?: Reference
	category?: Reference
	fixed_version?: Reference
	watchers?: Reference[] | null
	custom_fields?: (Reference & { value: string | string[] | null })[]
	attachments?: { id: number; filename: string; filesize: number; content_type?: string; created_on?: string }[]
	children?: LinkedIssue[]
	relations?: Relation[]
	journals?: Journal[]
}

export interface Journal {
	id: number
	created_on?: string
	user?: Reference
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
export type TimeEntry = { id: number; user: Named; spent_on: string; hours: number | string; activity?: Reference; comments?: string; issue?: Reference; project?: Reference }
export type Project = Named & { description?: string; identifier?: string }
export type Membership = { id: number; user?: Reference; group?: Reference; roles: Named[] }
export type RelationType = 'relates' | 'duplicates' | 'duplicated' | 'blocks' | 'blocked' | 'precedes' | 'follows' | 'copied_to' | 'copied_from'
