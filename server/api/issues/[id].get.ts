import { positiveId, defineRedmineHandler } from '#server/redmine/context'
import { issueDetails } from '#server/redmine/detail'

/** Проверяет номер задачи из маршрута и собирает карточку с правами текущего пользователя. */
export default defineRedmineHandler((client, event) => issueDetails(client, positiveId(getRouterParam(event, 'id'))))
