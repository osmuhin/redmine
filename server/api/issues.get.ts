import type { IssuePreview } from '#shared/types/issue'
import { redmineList, requireRedmine } from '../redmine/client'
import { issuePreview, type Issue } from '../redmine/preview'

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

		group.push(issuePreview(issue))
	}

	return { primary, secondary }
})
