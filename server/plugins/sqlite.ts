import type { DatabaseSync } from 'node:sqlite'
import { openDatabase } from '#server/database/sqlite'

declare module 'h3' {
	interface H3EventContext {
		db: DatabaseSync
	}
}

export default defineNitroPlugin(nitro => {
	if (import.meta.prerender) return

	const { db } = openDatabase()

	nitro.hooks.hook('request', event => {
		event.context.db = db
	})

	nitro.hooks.hook('close', () => db.close())
})
