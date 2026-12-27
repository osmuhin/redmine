import { computed, shallowRef, type Ref } from 'vue'
import { getLocalTimeZone, parseDateTime, Time, toCalendarDate, toCalendarDateTime, today, toTime, type CalendarDate } from '@internationalized/date'

/** Reka работает с календарными датами, а наружу отдаём локальную ISO-строку без часового пояса. */
export function useDatePicker(model: Ref<string | null>, withTime: () => boolean) {
	const date = computed(() => {
		if (!model.value) return null

		const value = parseDateTime(model.value)

		return withTime() ? value : toCalendarDate(value)
	})

	const currentDay = shallowRef<CalendarDate>()
	const day = shallowRef<CalendarDate | null>(null)
	const clock = shallowRef<Time | null>(null)

	// При повторном открытии отбрасываем неподтверждённые изменения и обновляем «Сегодня».
	function begin() {
		const value = date.value

		currentDay.value = today(getLocalTimeZone())
		day.value = value ? toCalendarDate(value) : null

		if (withTime()) {
			day.value ??= currentDay.value
			clock.value = value && 'hour' in value ? toTime(value) : new Time()
		}
	}

	function shift(minutes: number) {
		if (clock.value) clock.value = clock.value.add({ minutes })
	}

	function commit() {
		if (!day.value) return

		if (withTime()) {
			if (!clock.value) return

			model.value = toCalendarDateTime(day.value, clock.value).toString()
		} else {
			model.value = day.value.toString()
		}
	}

	return { date, currentDay, day, clock, begin, shift, commit }
}
