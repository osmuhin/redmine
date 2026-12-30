import { positiveId, defineRedmineHandler } from '#server/redmine/context'

export default defineRedmineHandler(async (client, event) => {
	const id = positiveId(getRouterParam(event, 'id'))
	const fileId = positiveId(getRouterParam(event, 'file'))
	const { stream, encodedName } = await client.files.download(id, fileId)

	setResponseHeader(event, 'Content-Type', 'application/octet-stream')
	setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
	setResponseHeader(event, 'Content-Disposition', "attachment; filename*=UTF-8''" + encodedName)

	return sendStream(event, stream)
})
