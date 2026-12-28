// Статичные примеры из макета «Мои задачи».
export interface TaskPreview {
	id: number
	title: string
	project: string
	type: string
	status: 'В работе' | 'Новая' | 'На проверке' | 'Отложена'
	author: string
	updated: string
	due?: string
	overdue?: boolean
}

export const primaryTasks: TaskPreview[] = [
	{
		id: 1842,
		title: 'Исправить авторизацию через API',
		project: 'Корпоративный портал',
		type: 'Ошибка',
		status: 'В работе',
		author: 'Александр Иванов',
		updated: '23 дек., 10:24',
		due: '25 дек. 2026'
	},
	{
		id: 1836,
		title: 'Добавить фильтрацию по проектам',
		project: 'Корпоративный портал',
		type: 'Улучшение',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '23 дек., 09:15',
		due: '28 дек. 2026'
	},
	{
		id: 1829,
		title: 'Обновить зависимости Laravel',
		project: 'Инфраструктура',
		type: 'Задача',
		status: 'На проверке',
		author: 'Иван Петров',
		updated: '22 дек., 17:40',
		due: '24 дек. 2026'
	},
	{
		id: 1814,
		title: 'Ошибка при сохранении заказа',
		project: 'Интернет-магазин',
		type: 'Ошибка',
		status: 'В работе',
		author: 'Мария Соколова',
		updated: '22 дек., 14:12',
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
		updated: '19 дек., 16:08',
		due: '29 дек. 2026'
	},
	{
		id: 1793,
		title: 'Настроить резервное копирование',
		project: 'Инфраструктура',
		type: 'Задача',
		status: 'На проверке',
		author: 'Иван Петров',
		updated: '18 дек., 11:30',
		due: '25 дек. 2026'
	},
	{
		id: 1782,
		title: 'Исправить отображение уведомлений',
		project: 'Корпоративный портал',
		type: 'Ошибка',
		status: 'В работе',
		author: 'Мария Соколова',
		updated: '17 дек., 15:20',
		due: '21 дек. 2026',
		overdue: true
	}
]

export const secondaryTasks: TaskPreview[] = [
	{
		id: 1776,
		title: 'Обновить документацию API',
		project: 'Корпоративный портал',
		type: 'Задача',
		status: 'Новая',
		author: 'Иван Петров',
		updated: '20 дек., 11:10',
		due: '30 дек. 2026'
	},
	{
		id: 1764,
		title: 'Улучшить логирование ошибок',
		project: 'Инфраструктура',
		type: 'Улучшение',
		status: 'Отложена',
		author: 'Александр Иванов',
		updated: '19 дек., 14:35'
	},
	{
		id: 1759,
		title: 'Проверить адаптивность карточек',
		project: 'Интернет-магазин',
		type: 'Задача',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '18 дек., 10:20',
		due: '29 дек. 2026'
	},
	{
		id: 1741,
		title: 'Обновить тестовые данные',
		project: 'Корпоративный портал',
		type: 'Задача',
		status: 'Отложена',
		author: 'Иван Петров',
		updated: '17 дек., 15:10'
	},
	{
		id: 1728,
		title: 'Уточнить требования к отчётам',
		project: 'Корпоративный портал',
		type: 'Задача',
		status: 'Новая',
		author: 'Мария Соколова',
		updated: '16 дек., 09:00',
		due: '30 дек. 2026'
	}
]
