export interface HistorySettings {
	hideChanges: boolean
	sortOrder: 'newest' | 'oldest'
	revision: number
}

export const defaultHistorySettings: HistorySettings = {
	hideChanges: false,
	sortOrder: 'newest',
	revision: 0
}
