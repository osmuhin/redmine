import { defineRedmineHandler, readIssueChange } from '#server/redmine/context'

export default defineRedmineHandler(async (client, event) => {
	const { id, targetId } = await readIssueChange(event, client.userId, 'assigneeId')

	await client.issues.update(id, { assigned_to_id: targetId })

	return { ok: true }
})
