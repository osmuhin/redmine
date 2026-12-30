import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { Credentials, loginRedmine, WebSession } from './redmine.ts'

export const sessionLifetime = 7 * 24 * 60 * 60
const keyVersion = 1

/**
 * Читает базовый адрес Redmine и 32-байтовый ключ шифрования из окружения.
 * Добавляет завершающий слеш к пути и проверяет протокол и отсутствие реквизитов в URL.
 */
export function authConfig() {
	const base = new URL(process.env.REDMINE_URL || '')
	const key = Buffer.from(process.env.AUTH_ENCRYPTION_KEY || '', 'base64')

	if (!base.pathname.endsWith('/')) {
		base.pathname += '/'
	}

	if (base.username || base.password || base.search || base.hash || key.length !== 32) {
		throw new Error('Invalid auth configuration')
	}

	if (base.protocol !== 'https:' && !isLocalHttp(base)) {
		throw new Error('Redmine requires HTTPS')
	}

	return { base, key }
}

/** Разрешает локальную разработку по HTTP на `localhost` и адресах обратной связи IPv4 и IPv6. */
export function isLocalHttp(url: URL) {
	return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
}

type Config = ReturnType<typeof authConfig>

/** Вычисляет SHA-256 токена для поиска сессии в SQLite без сохранения исходной cookie. */
function tokenHash(token: string) {
	return createHash('sha256').update(token).digest()
}

/**
 * Шифрует JSON через AES-256-GCM со случайным одноразовым значением для каждой записи.
 *
 * @param scope - Контекст записи, который вместе с адресом Redmine участвует в проверке подлинности.
 * @returns Буфер из 12 байт одноразового значения, 16 байт тега и зашифрованных данных.
 */
function seal(config: Config, scope: string, value: unknown) {
	const nonce = randomBytes(12)
	const cipher = createCipheriv('aes-256-gcm', config.key, nonce)

	cipher.setAAD(Buffer.from(config.base.href + ':' + scope))

	const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])

	return Buffer.concat([nonce, cipher.getAuthTag(), encrypted])
}

/**
 * Разбирает буфер из `seal`, проверяет тег для текущего адреса Redmine и контекста записи, затем читает JSON.
 *
 * @throws Ошибку при несовпадении ключа или контекста, повреждении буфера либо некорректном JSON.
 */
function unseal<T>(config: Config, scope: string, data: Uint8Array): T {
	const cipher = createDecipheriv('aes-256-gcm', config.key, data.subarray(0, 12))

	cipher.setAAD(Buffer.from(config.base.href + ':' + scope))
	cipher.setAuthTag(data.subarray(12, 28))

	const json = Buffer.concat([cipher.update(data.subarray(28)), cipher.final()])

	return JSON.parse(json.toString())
}

/**
 * В одной транзакции обновляет зашифрованные реквизиты пользователя и создаёт сессию устройства.
 * Удаляет истёкшие записи и отзывает переданный предыдущий токен. У других устройств остаются свои cookies.
 *
 * @param login - Результат успешного входа в Redmine с подтверждённым ID.
 * @param previous - Старый токен обёртки из браузера, если он есть.
 * @returns Новый случайный токен для HttpOnly cookie. В SQLite сохраняется его хеш.
 */
export function createSession(db: DatabaseSync, config: Config, credentials: Credentials, login: Awaited<ReturnType<typeof loginRedmine>>, previous?: string) {
	const token = randomBytes(32).toString('base64url')
	const hash = tokenHash(token)
	const { id, name } = login.user
	const secrets = seal(config, 'credentials:' + id, { ...credentials, apiKey: login.apiKey })
	const cookies = seal(config, 'session:' + id + ':' + hash.toString('hex'), { name, cookies: login.cookies })

	db.exec('BEGIN IMMEDIATE')

	try {
		db.prepare('INSERT INTO users (redmine_user_id) VALUES (?) ON CONFLICT DO NOTHING').run(id)

		const userId = db.prepare('SELECT id FROM users WHERE redmine_user_id = ?').get(id)?.id

		if (typeof userId !== 'number') {
			throw new Error('Missing local user')
		}

		db.prepare(`
			INSERT INTO redmine_credentials (user_id, encrypted_data, key_version) VALUES (?, ?, ?)
			ON CONFLICT(user_id) DO UPDATE SET encrypted_data = excluded.encrypted_data, key_version = excluded.key_version, status = 'active'
		`).run(userId, secrets, keyVersion)

		db.prepare('DELETE FROM sessions WHERE expires_at <= unixepoch()').run()

		if (previous) {
			revokeSession(db, previous)
		}

		db.prepare(`
			INSERT INTO sessions (token_hash, user_id, method, expires_at, encrypted_cookies, key_version)
			VALUES (?, ?, 'redmine', unixepoch() + ?, ?, ?)
		`).run(hash, userId, sessionLifetime, cookies, keyVersion)

		db.exec('COMMIT')

		return token
	} catch (error) {
		if (db.isTransaction) {
			db.exec('ROLLBACK')
		}

		throw error
	}
}

/**
 * Находит действующую сессию по хешу токена и расшифровывает её данные локально.
 *
 * @returns Профиль, cookies и адрес Redmine либо `null`, если сессия отсутствует, истекла или не прошла проверку.
 */
export function readSession(db: DatabaseSync, token?: string) {
	if (!token || !/^[\w-]{43}$/.test(token)) {
		return null
	}

	const hash = tokenHash(token)

	const row = db.prepare(`
		SELECT users.redmine_user_id, sessions.encrypted_cookies FROM sessions JOIN users ON users.id = sessions.user_id
		WHERE token_hash = ? AND expires_at > unixepoch() AND key_version = ?
	`).get(hash, keyVersion)

	if (!row || !(row.encrypted_cookies instanceof Uint8Array)) {
		return null
	}

	try {
		const config = authConfig()
		const id = Number(row.redmine_user_id)
		const scope = 'session:' + id + ':' + hash.toString('hex')
		let previous = row.encrypted_cookies
		const { name, cookies } = unseal<WebSession>(config, scope, previous)

		/**
		 * Заменяет cookies только у этой действующей сессии и только для прочитанной версии.
		 * Поздний ответ не перезапишет обновление другого запроса и не восстановит отозванный токен.
		 */
		function saveCookies(updated: WebSession['cookies']) {
			const encrypted = seal(config, scope, { name, cookies: updated })

			const result = db.prepare(`
				UPDATE sessions SET encrypted_cookies = ?
				WHERE token_hash = ? AND encrypted_cookies = ? AND key_version = ? AND expires_at > unixepoch()
			`).run(encrypted, hash, previous, keyVersion)

			if (result.changes === 1) {
				previous = encrypted
			}
		}

		return { user: { id, name }, cookies, base: config.base, saveCookies }
	} catch {
		return null
	}
}

/**
 * Объединяет cookies текущего устройства с персональным API-ключом из активных реквизитов пользователя.
 *
 * @returns Данные для серверного клиента либо `null` при недействительной сессии или недоступных реквизитах.
 */
export function readRedmineAccess(db: DatabaseSync, token?: string) {
	const session = readSession(db, token)

	if (!session) {
		return null
	}

	const row = db.prepare(`
		SELECT encrypted_data FROM redmine_credentials JOIN users ON users.id = user_id
		WHERE redmine_user_id = ? AND key_version = ? AND status = 'active'
	`).get(session.user.id, keyVersion)

	if (!(row?.encrypted_data instanceof Uint8Array)) {
		return null
	}

	try {
		const { apiKey } = unseal<{ apiKey?: string }>(authConfig(), 'credentials:' + session.user.id, row.encrypted_data)

		return { base: session.base, cookies: session.cookies, saveCookies: session.saveCookies, apiKey, userId: session.user.id }
	} catch {
		return null
	}
}

/** Удаляет по хешу токена одну локальную сессию, сохраняя реквизиты и остальные входы пользователя. */
export function revokeSession(db: DatabaseSync, token: string) {
	db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
}
