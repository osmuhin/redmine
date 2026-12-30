import { randomBytes } from 'node:crypto'
import type { H3Event } from 'h3'
import { cookieOptions, getAuthSession } from './http'
import { authConfig, seal, tokenHash, unseal } from './sessions'
import { yandexEnabled } from './yandex'

const cookie = 'yandex_flow'
const lifetime = 600

type Flow = {
	origin: string
	issue?: string
	session: string | null
}

type Authorization = Flow & { mode: 'login' | 'link'; verifier: string; fromProfile: boolean }
type Pending = Flow & { yandexId: string; login: string; redmineId: number | null }
type NewFlow = (Authorization & { state: string }) | (Pending & { state: null })

export function clearFlow(event: H3Event, options: ReturnType<typeof cookieOptions>) {
	const token = getCookie(event, cookie)

	if (!token) {
		return
	}

	event.context.db.prepare('DELETE FROM yandex_flows WHERE token_hash = ?').run(tokenHash(token))
	deleteCookie(event, cookie, options)
}

export function saveFlow(event: H3Event, options: ReturnType<typeof cookieOptions>, { state, ...flow }: NewFlow) {
	const db = event.context.db
	const token = randomBytes(32).toString('base64url')
	const hash = tokenHash(token)
	let data

	try {
		data = seal(authConfig(), 'yandex:' + hash.toString('hex'), flow)
	} catch {
		throw createError({ statusCode: 503 })
	}

	const previous = getCookie(event, cookie)

	db.prepare('DELETE FROM yandex_flows WHERE expires_at <= unixepoch()').run()

	if (previous) {
		db.prepare('DELETE FROM yandex_flows WHERE token_hash = ?').run(tokenHash(previous))
	}

	db.prepare(`
		INSERT INTO yandex_flows (token_hash, state_hash, encrypted_data, expires_at)
		VALUES (?, ?, ?, unixepoch() + ?)
	`).run(hash, state === null ? null : tokenHash(state), data, lifetime)

	setCookie(event, cookie, token, { ...options, maxAge: lifetime })
}

// Забираем state ровно один раз, до первого сетевого запроса.
export function takeAuthorization(event: H3Event, state: string) {
	const token = getCookie(event, cookie)

	if (!token) {
		return null
	}

	const hash = tokenHash(token)

	const row = event.context.db.prepare(`
		DELETE FROM yandex_flows WHERE token_hash = ? AND state_hash = ? AND expires_at > unixepoch()
		RETURNING encrypted_data
	`).get(hash, tokenHash(state))

	if (!(row?.encrypted_data instanceof Uint8Array)) {
		return null
	}

	const flow = unseal<Authorization>(authConfig(), 'yandex:' + hash.toString('hex'), row.encrypted_data)
	const origin = new URL(flow.origin)

	if (origin.host !== getRequestHost(event) || flow.session !== (getAuthSession(event)?.binding ?? null)) {
		return null
	}

	return { ...flow, options: cookieOptions(origin) }
}

export function pendingConfirmation(event: H3Event) {
	const token = getCookie(event, cookie)

	if (!token || !yandexEnabled()) {
		return null
	}

	const hash = tokenHash(token)

	const row = event.context.db.prepare(`
		SELECT encrypted_data FROM yandex_flows WHERE token_hash = ? AND state_hash IS NULL AND expires_at > unixepoch()
	`).get(hash)

	if (!(row?.encrypted_data instanceof Uint8Array)) {
		return null
	}

	const reference = hash.toString('hex')
	const flow = unseal<Pending>(authConfig(), 'yandex:' + reference, row.encrypted_data)

	if (flow.session !== (getAuthSession(event)?.binding ?? null)) {
		return null
	}

	return { ...flow, reference, pendingHash: hash }
}
