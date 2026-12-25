import type { Issue } from '~/types/issue'
import { orderPeople } from '~/utils/assignees'

const author = { id: '2', label: 'Автор' }
const maria = { id: '3', label: 'Мария' }

export const people = orderPeople(
	{ id: '1', label: 'Я' },
	author,
	[author, maria],
	[maria, { id: '4', label: 'Иван' }]
)

export function createIssues(): Issue[] {
	const first: Issue = {
		id: '1842',
		title: 'Исправить авторизацию через API',
		project: 'Корпоративный портал',
		author: { id: '2', label: 'Александр Иванов' },
		assignee: maria,
		status: 'InProgress',
		priority: 'High',
		progress: 35,
		parent: '',
		due: '2026-12-25',
		updated: '23 дек., 15:20'
	}

	return [
		first,
		{
			...first,
			id: '1843',
			title: 'Проверить обновление токена при одновременных запросах из нескольких вкладок',
			status: 'InReview',
			progress: 50,
			parent: first.id
		}
	]
}
