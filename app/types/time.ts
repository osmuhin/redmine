export interface Entry {
	id: string
	issueId: string
	date: string
	minutes: number
	activity: string
	comment: string
}

export type Draft = Omit<Entry, 'id'>
export type TimerState = 'Idle' | 'Running' | 'Paused'
