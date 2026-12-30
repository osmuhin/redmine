import { issueNumber } from '#shared/auth'

const messages = {
	cancelled: 'Вход через Яндекс отменён.',
	reauth: 'Подтвердите пароль Redmine и повторите подключение.',
	expired: 'Подтверждение Яндекс ID истекло. Начните вход заново.',
	conflict: 'Один из аккаунтов уже связан. Проверьте, какой Яндекс ID вы выбрали.',
	limited: 'Слишком много попыток. Попробуйте через минуту.',
	failed: 'Не удалось завершить вход через Яндекс. Попробуйте позже.'
}

export function useYandexAuth() {
	const route = useRoute()
	const { issue, yandex } = route.query
	const error = ref(typeof yandex === 'string' && Object.hasOwn(messages, yandex) ? messages[yandex as keyof typeof messages] : '')
	const busy = ref(false)
	const needsPassword = ref(false)

	function handleError(status: number, fallback: string) {
		if (status === 401 || status === 410) {
			return navigateTo('/login', { replace: true })
		}

		if (status === 428) {
			needsPassword.value = true
		} else if (status === 409) {
			error.value = 'Настройки входа изменились. Обновите страницу.'
		} else if (status === 429) {
			error.value = messages.limited
		} else if (status === 403) {
			error.value = 'Проверьте, требуется ли дополнительное подтверждение в Redmine.'
		} else {
			error.value = fallback
		}
	}

	async function start(mode: 'login' | 'link', userId?: number) {
		if (busy.value) {
			return
		}

		busy.value = true
		error.value = ''

		try {
			const source = mode === 'link' && route.path === '/profile/sign-in' ? 'profile' : undefined

			const { url } = await $fetch('/api/auth/yandex/start', {
				method: 'POST', body: { mode, issue: issueNumber(issue), userId, source }, retry: 0
			})

			window.location.assign(url)
		} catch (cause) {
			const status = authErrorStatus(cause)

			return handleError(status, status === 503 ? 'Вход через Яндекс ещё не настроен.' : messages.failed)
		} finally {
			busy.value = false
		}
	}

	return { start, busy, error, needsPassword, handleError }
}
