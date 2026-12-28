import type { IssuePreview } from '#shared/types/issue'
import { redmineList, requireRedmine } from '../redmine/client'

type Named = { name: string }

interface Issue {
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

export default defineEventHandler(async event => {
	const access = requireRedmine(event)

	const issues = await redmineList<Issue>(access, 'issues', {
		assigned_to_id: 'me',
		status_id: 'open',
		sort: 'updated_on:desc,id:desc'
	})

	const primary: IssuePreview[] = []
	const secondary: IssuePreview[] = []

	for (const issue of issues) {
		const group = issue.priority?.name === 'Второстепенная' ? secondary : primary

		group.push({
			id: issue.id,
			title: issue.subject,
			project: issue.project?.name ?? '—',
			type: issue.tracker?.name ?? '—',
			status: issue.status?.name ?? '—',
			author: issue.author?.name ?? '—',
			updatedOn: issue.updated_on ?? null,
			dueDate: issue.due_date ?? null
		})
	}

	return { primary, secondary }
})
