import { localDay } from '~/utils/taskPreview'

/** Возвращает реактивную локальную дату, запускает обновление при монтировании и снимает таймер при уходе со страницы. */
export function useLocalDay() {
	const today = ref(localDay(new Date()))
	let timer: ReturnType<typeof setTimeout>

	/** Пересчитывает день по часам браузера и назначает следующий запуск на ближайшую местную полночь. */
	function updateDay() {
		const now = new Date()

		today.value = localDay(now)
		timer = setTimeout(updateDay, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime())
	}

	onMounted(updateDay)
	onBeforeUnmount(() => clearTimeout(timer))

	return today
}
