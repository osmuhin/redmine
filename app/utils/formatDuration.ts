/** Продолжительность в минутах, без сброса часов после суток. */
export function formatDuration(minutes: number) {
	return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
}
