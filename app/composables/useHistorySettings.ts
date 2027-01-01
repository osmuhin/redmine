import { useToastManager } from 'reka-ui'
import { defaultHistorySettings, type HistorySettings } from '#shared/types/history'

export function useHistorySettings() {
	const session = useAuthSession()
	const toast = useToastManager()
	const guest = ref(defaultHistorySettings)

	const settings = computed(() => session.data.value?.user ? session.data.value.history ?? defaultHistorySettings : guest.value)

	const saving = useState<number | null>('history-saving', () => null)

	async function change(patch: Partial<Pick<HistorySettings, 'hideChanges' | 'sortOrder'>>) {
		const current = session.data.value
		const previous = settings.value
		const next = { ...previous, ...patch }

		if (!current?.user) {
			guest.value = next

			return
		}

		const userId = current.user.id

		session.data.value = { ...current, history: next }

		// Пока запрос в пути, накапливаем изменения и отправляем их уже с новой ревизией.
		if (saving.value === userId) {
			return
		}

		saving.value = userId

		try {
			let revision = previous.revision

			while (session.data.value?.user?.id === userId) {
				const { hideChanges, sortOrder } = settings.value

				const saved = await $fetch('/api/settings/history', {
					method: 'POST',
					body: { userId, hideChanges, sortOrder, revision }
				})

				if (session.data.value?.user?.id !== userId) {
					return
				}

				revision = saved.revision

				if (settings.value.hideChanges === hideChanges && settings.value.sortOrder === sortOrder) {
					session.data.value = { ...session.data.value, history: saved }

					return
				}
			}
		} catch {
			if (session.data.value?.user?.id === userId) {
				toast.add({ status: 'error', title: 'Не удалось сохранить настройки истории' })
				await session.refresh()
			}
		} finally {
			if (saving.value === userId) {
				saving.value = null
			}
		}
	}

	return { settings, change }
}
