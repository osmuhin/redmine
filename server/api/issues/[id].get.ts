import { positiveId, defineRedmineHandler } from '#server/redmine/context'
import { issueDetails } from '#server/redmine/detail'

export default defineRedmineHandler((client, event) => issueDetails(client, positiveId(getRouterParam(event, 'id'))))
