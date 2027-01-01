interface IssueMenu {
	currentId: number | null
	items: { id: number; label: string }[]
}

export interface IssueOptions {
	statuses: IssueMenu
	assignees: IssueMenu
}

export interface IssuePreview {
	id: number
	title: string
	project: string
	type: string
	status: string
	author: string
	updatedOn: string | null
	dueDate: string | null
}

export interface IssueLink {
	id: number
	title: string
	status: string
	person: string
	dueDate: string | null
	progress: number | null
	relation?: string
}

export interface IssueJournal {
	id: number
	author: string
	date: string | null
	private: boolean
	notes: string
	changes: { field?: 'status_id' | 'assigned_to_id' | 'estimated_hours'; label: string; from: string; to: string }[]
}

export interface IssueDetails extends IssuePreview {
	statusId: number | null
	description: string
	projectDescription: string
	authorId: number | null
	assigneeId: number | null
	participantIds: number[]
	assignee: string | null
	priority: string | null
	category: string | null
	version: string | null
	parentId: number | null
	private: boolean
	createdOn: string | null
	startDate: string | null
	progress: number | null
	spentHours: number | null
	estimatedHours: number | null
	watchers: string[]
	customFields: { name: string; value: string }[]
	attachments: { id: number; name: string; size: number | null; date: string | null }[]
	children: IssueLink[]
	related: IssueLink[]
	journals: IssueJournal[]
}
