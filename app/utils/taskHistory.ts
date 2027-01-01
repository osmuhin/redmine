import type { IssueDetails } from '../../shared/types/issue'

export function taskHistory(issue: Pick<IssueDetails, 'journals'>, hideChanges: boolean) {
	return issue.journals
		.filter(item => item.notes.trim() || item.changes.length)
		.map(item => ({ ...item, message: item.notes, hidden: hideChanges && !item.notes.trim() }))
}
