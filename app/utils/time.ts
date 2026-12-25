import type { Entry } from '../types/time'

export function duration(h: string, m: string) {
	if (!/^\d{0,2}$/.test(h) || !/^\d{0,2}$/.test(m) || Number(m) > 59) return null

	return Number(h) * 60 + Number(m) || null
}

export function timeLabel(minutes: number) {
	return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
}

export function total(entries: Entry[], date: string) {
	return entries.reduce((sum, e) => (e.date === date ? sum + e.minutes : sum), 0)
}

export function missing(entries: Entry[], workdays: string[], today: string, target: number) {
	return [...new Set(workdays)]
		.filter((d) => d < today)
		.reduce((sum, date) => sum + Math.max(0, target - total(entries, date)), 0)
}
