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
