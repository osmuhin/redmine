export const statuses = {
	New: 'Новая',
	InProgress: 'В работе',
	InReview: 'На проверке',
	Resolved: 'Решена'
}

export const priorities = {
	Low: 'Низкий',
	Normal: 'Обычный',
	High: 'Высокий',
	Urgent: 'Срочный'
}

export type Status = keyof typeof statuses
export type Priority = keyof typeof priorities
