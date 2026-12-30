import { defineRedmineHandler } from '#server/redmine/context'

/**
 * Проверяет календарную дату `YYYY-MM-DD` и загружает трудозатраты за этот день.
 * Сверяет автора и дату каждой записи, суммирует часы и округляет общий итог до целых минут.
 */
export default defineRedmineHandler(async (client, event) => {
	const { date } = getQuery(event)

	if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
		throw createError({ statusCode: 400 })
	}

	const entries = await client.timeEntries.list({ spent_on: date })
	let hours = 0

	for (const entry of entries) {
		if (entry.user?.id !== client.userId || entry.spent_on !== date) {
			continue
		}

		const value = typeof entry.hours === 'string' && entry.hours.trim() ? Number(entry.hours) : entry.hours

		if (typeof value !== 'number' || !Number.isFinite(value)) {
			throw createError({ statusCode: 502 })
		}

		hours += value
	}

	return { minutes: Math.round(hours * 60) }
})
