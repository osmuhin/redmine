const elapsed = new Intl.RelativeTimeFormat('ru-RU')
const dayMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })

/** Возвращает подпись и время следующего обновления в миллисекундах Unix. */
export function relativeTime(value: string | Date | number | null | undefined, now = Date.now()) {
	const date = new Date(value ?? NaN)
	const timestamp = date.getTime()

	if (!Number.isFinite(timestamp)) {
		return { text: '—', nextUpdate: null }
	}

	const age = now - timestamp

	if (age >= 0 && age < 3600000) {
		const seconds = age < 60000
		const unit = seconds ? 1000 : 60000
		const count = Math.max(1, Math.floor(age / unit))

		return {
			text: elapsed.format(-count, seconds ? 'second' : 'minute'),
			nextUpdate: timestamp + (count + 1) * unit
		}
	}

	const today = new Date(now)

	today.setHours(0, 0, 0, 0)

	const yesterday = new Date(today)

	yesterday.setDate(today.getDate() - 1)

	const tomorrow = new Date(today)

	tomorrow.setDate(today.getDate() + 1)

	const sameYear = date.getFullYear() === today.getFullYear()
	let label = dayMonth.format(date) + (sameYear ? '' : ' ' + date.getFullYear() + ' г.,')

	if (date >= today && date < tomorrow) {
		label = 'Сегодня'
	} else if (date >= yesterday && date < today) {
		label = 'Вчера'
	}

	return {
		text: label + ' в ' + clock.format(date),
		nextUpdate: !sameYear && date < yesterday ? null : Math.min(tomorrow.getTime(), age < 0 ? timestamp : Infinity)
	}
}
