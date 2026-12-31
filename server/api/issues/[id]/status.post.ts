import { defineRedmineHandler, readIssueChange } from '#server/redmine/context'

export default defineRedmineHandler(async (client, event) => {
	const { id, targetId } = await readIssueChange(event, client.userId, 'statusId')

	await client.issues.update(id, { status_id: targetId })

	return { ok: true }
})
