// Статичные примеры из макетов задач.
export interface TaskPreview {
	id: number
	to?: string
	title: string
	project: string
	type: string
	status: string
	author: string
	updated: string
	due?: string
	overdue?: boolean
}

export const demoProjectResources = [
	'Сайт: https://portal.example.org/',
	'Тестовая площадка: https://test.portal.example.org/',
	'*Тип клиента:* А',
	'CMS – 1С-Битрикс 25.0',
	'"Макет в Figma":https://design.example.org/portal',
	'"Sugar":https://crm.example.org/portal',
	'"Проект в Canape CRM":https://canapecrm.example.org/projects/portal',
	'Файловый сервер: /projects/portal',
	'Тип выкладки: по гиту'
].join('\n')

export const task1842 = {
	id: 1842,
	to: '/tasks/1842',
	title: 'Исправить авторизацию через API',
	project: 'Корпоративный портал',
	type: 'Ошибка',
	status: 'В работе',
	author: 'Александр Иванов',
	updated: '2026-12-23T10:24',
	due: '25 дек. 2026'
} satisfies TaskPreview

const backupTask = {
	id: 1793,
	title: 'Настроить резервное копирование',
	project: 'Инфраструктура',
	type: 'Задача',
	status: 'На проверке',
	author: 'Иван Петров',
	updated: '2026-12-18T11:30',
	due: '25 дек. 2026'
} satisfies TaskPreview

const docsTask = {
	id: 1776,
	title: 'Обновить документацию API',
	project: 'Корпоративный портал',
	type: 'Задача',
	status: 'Новая',
	author: 'Иван Петров',
	updated: '2026-12-20T11:10',
	due: '30 дек. 2026'
} satisfies TaskPreview

export const primaryTasks: TaskPreview[] = [
	task1842,
	{
		id: 1836,
		title: 'Добавить фильтрацию по проектам',
		project: 'Корпоративный портал',
		type: 'Улучшение',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '2026-12-23T09:15',
		due: '28 дек. 2026'
	},
	{
		id: 1829,
		title: 'Обновить зависимости Laravel',
		project: 'Инфраструктура',
		type: 'Задача',
		status: 'На проверке',
		author: 'Иван Петров',
		updated: '2026-12-22T17:40',
		due: '24 дек. 2026'
	},
	{
		id: 1814,
		title: 'Ошибка при сохранении заказа',
		project: 'Интернет-магазин',
		type: 'Ошибка',
		status: 'В работе',
		author: 'Мария Соколова',
		updated: '2026-12-22T14:12',
		due: '22 дек. 2026',
		overdue: true
	},
	{
		id: 1808,
		title: 'Оптимизировать запросы каталога',
		project: 'Интернет-магазин',
		type: 'Задача',
		status: 'Новая',
		author: 'Александр Иванов',
		updated: '2026-12-19T16:08',
		due: '29 дек. 2026'
	},
	backupTask,
	{
		id: 1782,
		title: 'Исправить отображение уведомлений',
		project: 'Корпоративный портал',
		type: 'Ошибка',
		status: 'В работе',
		author: 'Мария Соколова',
		updated: '2026-12-17T15:20',
		due: '21 дек. 2026',
		overdue: true
	}
]

export const secondaryTasks: TaskPreview[] = [
	docsTask,
	{
		id: 1764,
		title: 'Улучшить логирование ошибок',
		project: 'Инфраструктура',
		type: 'Улучшение',
		status: 'Отложена',
		author: 'Александр Иванов',
		updated: '2026-12-19T14:35'
	},
	{
		id: 1759,
		title: 'Проверить адаптивность карточек',
		project: 'Интернет-магазин',
		type: 'Задача',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '2026-12-18T10:20',
		due: '29 дек. 2026'
	},
	{
		id: 1741,
		title: 'Обновить тестовые данные',
		project: 'Корпоративный портал',
		type: 'Задача',
		status: 'Отложена',
		author: 'Иван Петров',
		updated: '2026-12-17T15:10'
	},
	{
		id: 1728,
		title: 'Уточнить требования к отчётам',
		project: 'Корпоративный портал',
		type: 'Задача',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '2026-12-16T09:00',
		due: '30 дек. 2026'
	}
]

export const relatedTasks = [
	{ ...backupTask, relation: 'Блокируется задачей' },
	{ ...docsTask, relation: 'Связана с' }
]

export const subtasks = [
	{ id: 1843, title: 'Проверить обновление токена', status: 'В работе', assignee: 'Мария Соколова', due: '24 дек. 2026', progress: 50 },
	{ id: 1844, title: 'Добавить регрессионные тесты API', status: 'Новая', assignee: 'Иван Петров', due: '25 дек. 2026', progress: 0 }
] as const
