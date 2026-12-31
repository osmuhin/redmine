import { CookieJar } from 'tough-cookie'

/** Хранилище одной тестовой сессии с тем же интерфейсом, что и у readRedmineAccess. */
export function testAccess(base, { saveCookies, ...options } = {}) {
	const jar = new CookieJar()

	jar.setCookieSync('sid=web; Secure; HttpOnly', base.href)

	let cookies = jar.serializeSync()

	function save(updated) {
		cookies = updated
	}

	return {
		base, userId: 42, apiKey: 'key-42', binding: crypto.randomUUID(),
		isActive: () => true,
		readCookies: () => ({ cookies, saveCookies: saveCookies ?? save }),
		...options
	}
}
