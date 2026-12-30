/**
 * Загружает текущего пользователя в браузере и разделяет результат между страницей и шапкой.
 * Одновременные обращения с ключом `auth-session` ждут один запрос. При ошибке автоматического повтора нет.
 */
export function useAuthSession() {
	return useFetch('/api/auth/session', { key: 'auth-session', server: false, dedupe: 'defer', retry: 0 })
}

export function clearAuthData() {
	clearNuxtData(['auth-session', 'home-session', 'yandex-session', 'my-issues', 'my-time-today'])
}

export function authErrorStatus(cause: unknown) {
	return cause && typeof cause === 'object' && 'statusCode' in cause ? Number(cause.statusCode) : 0
}
