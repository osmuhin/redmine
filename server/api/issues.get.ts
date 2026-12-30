import type { IssuePreview } from '#shared/types/issue'
import { defineRedmineHandler } from '#server/redmine/context'
import { issuePreview } from '#server/redmine/preview'

export default defineRedmineHandler(async client => {
	const issues = await client.issues.list({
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
