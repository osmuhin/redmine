const messages: Record<number, string> = {
	400: 'Проверьте данные запроса.',
	401: 'Сессия истекла. Войдите заново.',
	403: 'Это действие больше недоступно.',
	404: 'Задача не найдена или недоступна.',
	409: 'Данные задачи изменились с момента загрузки.',
	413: 'Размер данных превышает допустимый.',
	422: 'Redmine отклонил изменение. Проверьте обязательные поля в оригинале задачи.',
	429: 'Слишком много запросов. Попробуйте позже.'
}

export function normalizeTaskError(cause: unknown, operation: 'read' | 'write') {
	const error = cause as { statusCode?: number; status?: number } | null
	const status = Number(error?.statusCode ?? error?.status) || 0

	// При потере ответа сервер уже мог применить изменение.
	return messages[status] ?? (operation === 'write'
		? 'Неизвестно, сохранилось ли изменение в Redmine.'
		: 'Попробуйте открыть меню ещё раз.')
}
