export function formatDate(iso: string) {
	return iso.split('-').reverse().join('.')
}

export function monthCells(year: number, month: number): (string | null)[] {
	const first = Date.UTC(year, month - 1, 1)
	const pad = (new Date(first).getUTCDay() + 6) % 7
	const count = new Date(Date.UTC(year, month, 0)).getUTCDate()

	return [
		...Array<null>(pad).fill(null),
		...Array.from({ length: count }, (_, n) => new Date(first + n * 86400000).toISOString().slice(0, 10))
	]
}
