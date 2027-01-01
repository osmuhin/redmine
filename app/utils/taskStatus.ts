const colors = new Map([
	['В работе', 'text-success'],
	['Решена', 'text-success'],
	['Новая', 'text-info'],
	['На проверке', 'text-accent'],
	['К выкладке', 'text-accent'],
	['Отложена', 'text-warning'],
	['Повторная', 'text-warning'],
	['Закрыта', 'text-success'],
	['Отклонена', 'text-danger']
])

export function taskStatusColor(status: string) {
	return colors.get(status) ?? 'text-secondary'
}
