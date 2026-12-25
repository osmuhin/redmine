import type { Draft } from '../types/time'

export const today = '2026-12-23'

export function roundMinutes(seconds: number) {
	return seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0
}

export function emptyDraft(date: string, issueId = ''): Draft {
	return { date, issueId, minutes: 0, activity: 'Разработка', comment: '' }
}
