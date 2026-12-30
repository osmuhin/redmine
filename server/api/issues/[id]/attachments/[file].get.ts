import { pipeline } from 'node:stream/promises'
import { positiveId, defineRedmineHandler } from '#server/redmine/context'

/**
 * Проверяет номера задачи и файла, затем получает от клиента поток доступного вложения.
 * Отдаёт файл на скачивание с кодированным именем и запретом автоматического определения типа.
 */
export default defineRedmineHandler(async (client, event) => {
	const id = positiveId(getRouterParam(event, 'id'))
	const fileId = positiveId(getRouterParam(event, 'file'))
	const { res } = event.node
	const controller = new AbortController()

	const cancel = () => controller.abort()

	// Пользователь может отменить скачивание ещё до получения заголовков от Redmine.
	res.once('close', cancel)

	try {
		const { stream, encodedName } = await client.files.download(id, fileId, controller.signal)

		setResponseHeader(event, 'Content-Type', 'application/octet-stream')
		setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
		setResponseHeader(event, 'Content-Disposition', "attachment; filename*=UTF-8''" + encodedName)

		await pipeline(stream, res)
	} catch (error) {
		// После разрыва потока отправить HTTP-ошибку вместо файла уже нельзя.
		if (!res.destroyed) {
			throw error
		}
	} finally {
		res.off('close', cancel)
	}
})
