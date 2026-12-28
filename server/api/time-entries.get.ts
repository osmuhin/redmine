import { redmineList, requireRedmine } from '../redmine/client'

interface TimeEntry {
	id: number
	user: { id: number }
	spent_on: string
	hours: number | string
}

export default defineEventHandler(async event => {
	const access = requireRedmine(event)
	const { date } = getQuery(event)

	if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
		throw createError({ statusCode: 400 })
	}

	const entries = await redmineList<TimeEntry>(access, 'time_entries', { user_id: String(access.userId), spent_on: date })
	let hours = 0

	for (const entry of entries) {
		if (entry.user?.id !== access.userId || entry.spent_on !== date) continue

		const value = typeof entry.hours === 'string' && entry.hours.trim() ? Number(entry.hours) : entry.hours

		if (typeof value !== 'number' || !Number.isFinite(value)) throw createError({ statusCode: 502 })

		hours += value
	}

	return { minutes: Math.round(hours * 60) }
})
