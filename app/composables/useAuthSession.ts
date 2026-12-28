export function useAuthSession() {
	return useFetch('/api/auth/session', { key: 'auth-session', server: false, dedupe: 'defer', retry: 0 })
}
