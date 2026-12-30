import { parsePositiveId } from './utils/id.ts'

/** В параметрах входа и сохранённом состоянии Яндекс ID номер задачи остаётся строкой. */
export function issueNumber(value: unknown) {
	return parsePositiveId(value)?.toString()
}

/** После входа можно вернуться только к списку или к карточке конкретной задачи. */
export function taskDestination(value: unknown) {
	const issue = issueNumber(value)

	return issue ? '/tasks/' + issue : '/tasks'
}
