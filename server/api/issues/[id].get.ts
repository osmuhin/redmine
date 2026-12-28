import { positiveId, requireRedmine } from '../../redmine/client'
import { issueDetails } from '../../redmine/detail'

export default defineEventHandler(event => {
	const access = requireRedmine(event)

	return issueDetails(access, positiveId(getRouterParam(event, 'id')))
})
