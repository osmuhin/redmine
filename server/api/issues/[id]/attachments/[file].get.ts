import { positiveId, redmineRequest, requireRedmine } from '../../../../redmine/client'
import { fetchIssue } from '../../../../redmine/detail'

export default defineEventHandler(async event => {
	const access = requireRedmine(event)
	const id = positiveId(getRouterParam(event, 'id'))
	const fileId = positiveId(getRouterParam(event, 'file'))
	const issue = await fetchIssue(access, id, 'attachments')
	const file = issue.attachments?.find(item => item.id === fileId)

	if (!file) throw createError({ statusCode: 404 })
	if (!file.filename || file.filename === '.' || file.filename === '..' || /[/\\\r\n]/.test(file.filename)) throw createError({ statusCode: 502 })

	// Имя и номер берём из доступной задачи. content_url из ответа не используем.
	const filename = encodeURIComponent(file.filename).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))
	const path = 'attachments/download/' + file.id + '/' + filename
	const response = await redmineRequest(access, path, {}, AbortSignal.timeout(120000))

	if (!response.body) throw createError({ statusCode: 502 })

	setResponseHeader(event, 'Content-Type', 'application/octet-stream')
	setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
	setResponseHeader(event, 'Content-Disposition', "attachment; filename*=UTF-8''" + filename)

	return sendStream(event, response.body)
})
