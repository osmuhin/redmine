import { defineRedmineHandler, positiveId } from '#server/redmine/context'

export default defineRedmineHandler((client, event) => client.issues.options(positiveId(getRouterParam(event, 'id'))))
