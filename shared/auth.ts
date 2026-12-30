/** После входа можно вернуться только к списку или к карточке конкретной задачи. */
export function issueNumber(value: unknown) {
	return typeof value === 'string' && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) ? value : undefined
}

export function taskDestination(issue?: string) {
	return issueNumber(issue) ? '/tasks/' + issue : '/tasks'
}
