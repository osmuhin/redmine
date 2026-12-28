import { localDay } from '~/utils/taskPreview'

export function useLocalDay() {
	const today = ref(localDay(new Date()))
	let timer: ReturnType<typeof setTimeout>

	function updateDay() {
		const now = new Date()

		today.value = localDay(now)
		timer = setTimeout(updateDay, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime())
	}

	onMounted(updateDay)
	onBeforeUnmount(() => clearTimeout(timer))

	return today
}
