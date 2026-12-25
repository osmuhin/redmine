import type { Option } from './ui'

export const statuses = { New: 'Новая', InProgress: 'В работе', InReview: 'На проверке', Resolved: 'Решена' }
export const priorities = { Low: 'Низкий', Normal: 'Обычный', High: 'Высокий', Urgent: 'Срочный' }

export type Status = keyof typeof statuses
export type Priority = keyof typeof priorities

export interface Issue {
	id: string
	title: string
	project: string
	author: Option
	assignee: Option | null
	status: Status
	priority: Priority
	progress: number
	parent: string
	due: string
	updated: string
}

export type Note = { text: string; private: boolean; attachment: string | null }
export type FilterKey = 'project' | 'author' | 'activity'
