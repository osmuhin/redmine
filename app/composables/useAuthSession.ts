/**
 * Загружает текущего пользователя в браузере и разделяет результат между страницей и шапкой.
 * Одновременные обращения с ключом `auth-session` ждут один запрос. При ошибке автоматического повтора нет.
 */
export function useAuthSession() {
	return useFetch('/api/auth/session', { key: 'auth-session', server: false, dedupe: 'defer', retry: 0 })
}
