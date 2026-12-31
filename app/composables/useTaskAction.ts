import { useToastManager } from 'reka-ui'

export function useTaskAction(title: string, onForbidden?: () => void) {
	const toast = useToastManager()
	const pending = ref(false)

	async function run<T>(action: () => Promise<T>) {
		if (pending.value) return

		pending.value = true

		try {
			return await action()
		} catch (cause) {
			if (authErrorStatus(cause) === 403) onForbidden?.()

			toast.add({ status: 'error', title, description: normalizeTaskError(cause, 'write') })
		} finally {
			pending.value = false
		}
	}

	return { run, pending }
}
