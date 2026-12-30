import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import type { DatabaseSync, SQLOutputValue } from 'node:sqlite'
import type { Credentials, loginRedmine, WebSession } from '#server/redmine/auth'

export const sessionLifetime = 7 * 24 * 60 * 60
const passwordConfirmationLifetime = 15 * 60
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
export function tokenHash(token: string) {
	return createHash('sha256').update(token).digest()
}

/**
 * Шифрует JSON через AES-256-GCM со случайным одноразовым значением для каждой записи.
 *
 * @param scope - Контекст записи, который вместе с адресом Redmine участвует в проверке подлинности.
 * @returns Буфер из 12 байт одноразового значения, 16 байт тега и зашифрованных данных.
 */
export function seal(config: Config, scope: string, value: unknown) {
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
export function unseal<T>(config: Config, scope: string, data: Uint8Array): T {
	const cipher = createDecipheriv('aes-256-gcm', config.key, data.subarray(0, 12))

	cipher.setAAD(Buffer.from(config.base.href + ':' + scope))
	cipher.setAuthTag(data.subarray(12, 28))

	const json = Buffer.concat([cipher.update(data.subarray(28)), cipher.final()])

	return JSON.parse(json.toString())
}

export function linkYandex(db: DatabaseSync, id: number, yandexId: string) {
	const update = db.prepare(`
		UPDATE OR IGNORE users SET yandex_id = ?, yandex_prompted_at = unixepoch()
		WHERE redmine_user_id = ? AND yandex_id IS NULL
	`).run(yandexId, id)

	if (!update.changes) {
		throw createError({ statusCode: 409 })
	}
}

type YandexGrant = {
	yandexId: string
	session: string | null
} & (
	| { mode: 'confirm'; redmineId: number | null; pendingHash: Uint8Array }
	| { mode: 'auto'; redmineId: number; saved: Uint8Array }
)

export type SignInGrant = YandexGrant | {
	mode: 'reauth'
	session: string
	redmineId: number
	method: 'redmine' | 'yandex'
}

// Пока Redmine проверял пароль, пользователь мог выйти, отключить Яндекс или обновить реквизиты.
function confirmGrant(db: DatabaseSync, id: number, grant: SignInGrant) {
	if (grant.session && !db.prepare('SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > unixepoch()').get(Buffer.from(grant.session, 'hex'))) {
		throw createError({ statusCode: 410 })
	}

	if (grant.mode === 'reauth') {
		if (grant.redmineId !== id) {
			throw createError({ statusCode: 409 })
		}

		return
	}

	if (grant.mode === 'confirm') {
		const result = db.prepare('DELETE FROM yandex_flows WHERE token_hash = ? AND state_hash IS NULL AND expires_at > unixepoch()').run(grant.pendingHash)

		if (!result.changes) {
			throw createError({ statusCode: 410 })
		}
	}

	if (grant.redmineId === null) {
		return linkYandex(db, id, grant.yandexId)
	}

	if (grant.redmineId !== id || !db.prepare('SELECT 1 FROM users WHERE redmine_user_id = ? AND yandex_id = ?').get(id, grant.yandexId)) {
		throw createError({ statusCode: 409 })
	}

	if (grant.mode === 'auto' && !db.prepare(`
		SELECT 1 FROM redmine_credentials JOIN users ON users.id = user_id
		WHERE redmine_user_id = ? AND encrypted_data = ? AND status = 'active'
	`).get(id, grant.saved)) {
		throw createError({ statusCode: 409 })
	}
}

export type StoredCredentials = Credentials & { apiKey?: string }

/**
 * В одной транзакции обновляет зашифрованные реквизиты пользователя и создаёт сессию устройства.
 * Удаляет истёкшие записи и отзывает переданный предыдущий токен. У других устройств остаются свои cookies.
 *
 * @param login - Результат успешного входа в Redmine с подтверждённым ID.
 * @param previous - Старый токен обёртки из браузера, если он есть.
 * @param grant - Данные для повторной проверки привязки или сессии после запроса в Redmine.
 * @returns Новый токен для HttpOnly cookie и признак предложения привязать Яндекс ID.
 */
export function createSession(db: DatabaseSync, config: Config, credentials: StoredCredentials, login: Awaited<ReturnType<typeof loginRedmine>>, previous?: string, grant?: SignInGrant) {
	const token = randomBytes(32).toString('base64url')
	const hash = tokenHash(token)
	const { id, name } = login.user
	// После подтверждения сессии Яндекса по-прежнему отзываются при отключении привязки.
	const method = grant?.mode === 'reauth' ? grant.method : grant ? 'yandex' : 'redmine'
	const passwordConfirmed = grant?.mode !== 'auto'
	const cookies = seal(config, 'session:' + id + ':' + hash.toString('hex'), { name, cookies: login.cookies, passwordConfirmed })

	db.exec('BEGIN IMMEDIATE')

	try {
		db.prepare('INSERT INTO users (redmine_user_id) VALUES (?) ON CONFLICT DO NOTHING').run(id)

		if (grant) {
			confirmGrant(db, id, grant)
		}

		const user = db.prepare('SELECT id, yandex_id, yandex_prompted_at FROM users WHERE redmine_user_id = ?').get(id)
		const userId = user?.id

		if (!user || typeof userId !== 'number') {
			throw new Error('Missing local user')
		}

		// Автовход использует сохранённый пароль. Повторное шифрование тех же данных
		// изменило бы encrypted_data и прервало параллельный вход с другого устройства.
		if (passwordConfirmed || credentials.apiKey !== login.apiKey) {
			const secrets = seal(config, 'credentials:' + id, { ...credentials, apiKey: login.apiKey })

			db.prepare(`
				INSERT INTO redmine_credentials (user_id, encrypted_data, key_version) VALUES (?, ?, ?)
				ON CONFLICT(user_id) DO UPDATE SET encrypted_data = excluded.encrypted_data, key_version = excluded.key_version, status = 'active'
			`).run(userId, secrets, keyVersion)
		}

		db.prepare('DELETE FROM sessions WHERE expires_at <= unixepoch()').run()

		if (previous) {
			revokeSession(db, previous)
		}

		db.prepare(`
			INSERT INTO sessions (token_hash, user_id, method, expires_at, encrypted_cookies, key_version)
			VALUES (?, ?, ?, unixepoch() + ?, ?, ?)
		`).run(hash, userId, method, sessionLifetime, cookies, keyVersion)

		db.exec('COMMIT')

		return { token, offerYandex: !user.yandex_id && !user.yandex_prompted_at }
	} catch (error) {
		if (db.isTransaction) {
			db.exec('ROLLBACK')
		}

		throw error
	}
}

export function readWebSession(db: DatabaseSync, id: number, row: Record<string, SQLOutputValue>) {
	if (row.key_version !== keyVersion || !(row.token_hash instanceof Uint8Array) || !(row.encrypted_cookies instanceof Uint8Array)) {
		return null
	}

	try {
		const config = authConfig()
		const hash = row.token_hash
		const binding = Buffer.from(hash).toString('hex')
		const scope = 'session:' + id + ':' + binding
		let previous = row.encrypted_cookies
		const { name, cookies, passwordConfirmed } = unseal<WebSession & { passwordConfirmed?: boolean }>(config, scope, previous)

		/**
		 * Заменяет cookies только у этой действующей сессии и только для прочитанной версии.
		 * Поздний ответ не перезапишет обновление другого запроса и не восстановит отозванный токен.
		 */
		function saveCookies(updated: WebSession['cookies']) {
			const encrypted = seal(config, scope, { name, cookies: updated, passwordConfirmed })

			const result = db.prepare(`
				UPDATE sessions SET encrypted_cookies = ?
				WHERE token_hash = ? AND encrypted_cookies = ? AND key_version = ? AND expires_at > unixepoch()
			`).run(encrypted, hash, previous, keyVersion)

			if (result.changes === 1) {
				previous = encrypted
			}
		}

		return { user: { id, name }, cookies, base: config.base, binding, passwordConfirmed, saveCookies }
	} catch {
		return null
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

	const row = db.prepare(`
		SELECT users.redmine_user_id, users.yandex_id, sessions.method, token_hash, encrypted_cookies, key_version,
			sessions.created_at > unixepoch() - ? AS recent
		FROM sessions JOIN users ON users.id = sessions.user_id
		WHERE token_hash = ? AND expires_at > unixepoch()
	`).get(passwordConfirmationLifetime, tokenHash(token))

	if (!row) {
		return null
	}

	const session = readWebSession(db, Number(row.redmine_user_id), row)

	if (!session || (row.method !== 'redmine' && row.method !== 'yandex')) {
		return null
	}

	// У старых сессий Яндекса неизвестно, вводил ли пользователь пароль.
	const needsPassword = !row.recent || (row.method === 'yandex' && !session.passwordConfirmed)

	return { ...session, linked: !!row.yandex_id, method: row.method, needsPassword } as const
}

function credentialsById(db: DatabaseSync, id: number) {
	return db.prepare(`
		SELECT encrypted_data, key_version, status FROM redmine_credentials JOIN users ON users.id = user_id
		WHERE redmine_user_id = ?
	`).get(id)
}

/** Сохраняем исходную запись для проверки, что реквизиты не сменились во время автовхода. */
function decryptCredentials(id: number, row: Record<string, SQLOutputValue> | undefined) {
	if (row?.key_version !== keyVersion || !(row.encrypted_data instanceof Uint8Array)) {
		return null
	}

	try {
		const credentials = unseal<StoredCredentials>(authConfig(), 'credentials:' + id, row.encrypted_data)

		return { credentials, saved: row.encrypted_data }
	} catch {
		return null
	}
}

/** Для ручного подтверждения пароля логин нужен и при статусе reauth_required. */
export function redmineLogin(db: DatabaseSync, id: number) {
	const stored = decryptCredentials(id, credentialsById(db, id))

	if (!stored) {
		throw createError({ statusCode: 401 })
	}

	return stored.credentials.login
}

export function yandexAccount(db: DatabaseSync, yandexId: string) {
	const row = db.prepare(`
		SELECT redmine_user_id, encrypted_data, key_version, status FROM users
		LEFT JOIN redmine_credentials ON user_id = users.id WHERE yandex_id = ?
	`).get(yandexId)

	if (!row) {
		return null
	}

	const id = Number(row.redmine_user_id)
	const stored = row.status === 'active' ? decryptCredentials(id, row) : null

	if (!stored) {
		return { id }
	}

	return { id, credentials: stored.credentials, saved: stored.saved }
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

	const userId = session.user.id
	const row = credentialsById(db, userId)
	const stored = row?.status === 'active' ? decryptCredentials(userId, row) : null

	if (!stored) {
		return null
	}

	const { base, binding } = session
	const hash = Buffer.from(binding, 'hex')

	// Между обращениями к Redmine пользователь мог выйти или потерять доступ.
	const activeSession = db.prepare(`
		SELECT token_hash, encrypted_cookies, sessions.key_version
		FROM sessions JOIN redmine_credentials USING (user_id)
		WHERE token_hash = ? AND expires_at > unixepoch() AND status = 'active'
	`)

	/** После ожидания в очереди берём последнюю версию cookies этого устройства. */
	function readCookies() {
		const row = activeSession.get(hash)

		return row ? readWebSession(db, userId, row) : null
	}

	return { base, binding, readCookies, isActive: () => !!activeSession.get(hash), apiKey: stored.credentials.apiKey, userId }
}

/** Удаляет по хешу токена одну локальную сессию, сохраняя реквизиты и остальные входы пользователя. */
export function revokeSession(db: DatabaseSync, token: string) {
	db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
}
