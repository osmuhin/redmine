import type { IssuePreview } from '../../shared/types/issue'
import type { TaskPreview } from '../data/tasks'

const updatedFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const dueFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function localDay(date: Date) {
	const month = String(date.getMonth() + 1).padStart(2, '0')
	const day = String(date.getDate()).padStart(2, '0')

	return [date.getFullYear(), month, day].join('-')
}

export function taskPreview(issue: IssuePreview, today: string): TaskPreview {
	const { updatedOn, dueDate, ...task } = issue
	const updated = updatedOn ? Date.parse(updatedOn) : NaN
	const due = dueDate ? Date.parse(dueDate) : NaN

	// Срок в Redmine — календарная дата. Только время обновления переводим в часовой пояс браузера.
	return {
		...task,
		to: '/tasks/' + task.id,
		updated: Number.isFinite(updated) ? updatedFormat.format(updated) : '—',
		due: Number.isFinite(due) ? dueFormat.format(due).replace(/\sг\.$/, '') : undefined,
		overdue: !!dueDate && Number.isFinite(due) && dueDate < today
	}
}

const dateTimeFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export function taskDate(value?: string | null) {
	if (!value || !Number.isFinite(Date.parse(value))) return '—'

	return value.length === 10 ? dueFormat.format(new Date(value)).replace(/\sг\.$/, '') : dateTimeFormat.format(new Date(value))
}

export function taskHours(hours: number | null) {
	if (hours === null) return '—'

	const minutes = Math.round(hours * 60)

	return [Math.floor(minutes / 60) + ' ч', minutes % 60 ? minutes % 60 + ' мин' : ''].join(' ').trim()
}
