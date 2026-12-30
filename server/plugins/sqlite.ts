import type { DatabaseSync } from 'node:sqlite'
import { openDatabase } from '#server/database/sqlite'

declare module 'h3' {
	interface H3EventContext {
		db: DatabaseSync
	}
}

/**
 * Открывает одно соединение SQLite на экземпляр Nitro, пропуская предварительную генерацию страниц.
 * Передаёт соединение в `event.context.db` для каждого запроса и закрывает его при остановке сервера.
 */
export default defineNitroPlugin(nitro => {
	if (import.meta.prerender) {
		return
	}

	const { db } = openDatabase()

	nitro.hooks.hook('request', event => {
		event.context.db = db
	})

	nitro.hooks.hook('close', () => db.close())
})
