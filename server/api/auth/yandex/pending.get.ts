import { pendingConfirmation } from '../../../auth/yandexFlow'

export default defineEventHandler(event => {
	setResponseHeader(event, 'Cache-Control', 'private, no-store')

	const flow = pendingConfirmation(event)

	return flow ? { reference: flow.reference, login: flow.login, reauth: flow.redmineId !== null, issue: flow.issue } : null
})
