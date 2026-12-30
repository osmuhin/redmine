import { issueNumber } from '#shared/auth'

const messages = {
	cancelled: 'Вход через Яндекс отменён.',
	expired: 'Подтверждение Яндекс ID истекло. Начните вход заново.',
	conflict: 'Один из аккаунтов уже связан. Проверьте, какой Яндекс ID вы выбрали.',
	limited: 'Слишком много попыток. Попробуйте через минуту.',
	failed: 'Не удалось завершить вход через Яндекс. Попробуйте позже.'
}

export function useYandexAuth() {
	const { issue, yandex } = useRoute().query
	const error = ref(typeof yandex === 'string' && Object.hasOwn(messages, yandex) ? messages[yandex as keyof typeof messages] : '')
	const busy = ref(false)

	async function start(mode: 'login' | 'link', userId?: number) {
		if (busy.value) return

		busy.value = true
		error.value = ''

		try {
			const { url } = await $fetch('/api/auth/yandex/start', {
				method: 'POST', body: { mode, issue: issueNumber(issue), userId }, retry: 0
			})

			window.location.assign(url)
		} catch (cause) {
			const status = cause && typeof cause === 'object' && 'statusCode' in cause ? Number(cause.statusCode) : 0

			if (status === 401) return navigateTo('/login', { replace: true })

			if (status === 503) error.value = 'Вход через Яндекс ещё не настроен.'
			else if (status === 409) error.value = 'Настройки входа изменились. Обновите страницу.'
			else if (status === 429) error.value = messages.limited
			else error.value = messages.failed
		} finally {
			busy.value = false
		}
	}

	return { start, busy, error }
}
