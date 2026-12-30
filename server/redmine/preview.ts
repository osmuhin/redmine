import type { IssuePreview } from '#shared/types/issue'

type Named = { id?: number; name: string }

export interface Issue {
	id: number
	subject: string
	project?: Named
	tracker?: Named
	status?: Named
	priority?: Named
	author?: Named
	updated_on?: string
	due_date?: string
}

/** Выбирает общие поля списка и карточки, заменяя вложенные объекты Redmine их названиями. */
export function issuePreview(issue: Issue): IssuePreview {
	return {
		id: issue.id,
		title: issue.subject,
		project: issue.project?.name ?? '—',
		type: issue.tracker?.name ?? '—',
		status: issue.status?.name ?? '—',
		author: issue.author?.name ?? '—',
		updatedOn: issue.updated_on ?? null,
		dueDate: issue.due_date ?? null
	}
}
