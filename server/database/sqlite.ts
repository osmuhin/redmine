import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { migrations } from './migrations.ts'

type Migration = { name: string; sql: string }

/**
 * Сверяет имена и контрольные суммы применённых миграций, затем выполняет оставшиеся шаги по порядку.
 * Проверка и запись идут в одной транзакции с блокировкой записи. При ошибке изменения откатываются.
 *
 * @returns Имена миграций, применённых за этот запуск.
 */
function migrate(db: DatabaseSync, steps: readonly Migration[]) {
	// Два процесса, стартовавшие одновременно, должны сверять историю по очереди.
	db.exec('BEGIN IMMEDIATE')

	try {
		db.exec(`
			CREATE TABLE IF NOT EXISTS schema_migrations (
				id INTEGER PRIMARY KEY,
				name TEXT NOT NULL UNIQUE,
				checksum TEXT NOT NULL,
				applied_at INTEGER NOT NULL DEFAULT (unixepoch())
			) STRICT
		`)

		const history = db.prepare('SELECT name, checksum FROM schema_migrations ORDER BY id').all()
		const record = db.prepare('INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)')
		const applied: string[] = []

		for (const [index, row] of history.entries()) {
			const step = steps[index]

			if (!step || step.name !== row.name || checksum(step.sql) !== row.checksum) {
				throw new Error(`История миграций SQLite расходится с кодом на шаге ${row.name}`)
			}
		}

		for (const { name, sql } of steps.slice(history.length)) {
			try {
				db.exec(sql)
				record.run(name, checksum(sql))
				applied.push(name)
			} catch (cause) {
				throw new Error(`Ошибка миграции SQLite ${name}`, { cause })
			}
		}

		db.exec('COMMIT')

		return applied
	} catch (error) {
		if (db.isTransaction) {
			db.exec('ROLLBACK')
		}

		throw error
	}
}

/** Считает SHA-256 исходного SQL, чтобы при следующем запуске обнаружить правку применённой миграции. */
function checksum(sql: string) {
	return createHash('sha256').update(sql).digest('hex')
}

/** Включает журнал WAL и при блокировке `SQLITE_BUSY` допускает ещё три попытки с паузой 25 мс. */
function enableWal(db: DatabaseSync) {
	// При одновременном создании файла смена режима может вернуть SQLITE_BUSY без ожидания timeout.
	const SQLITE_BUSY = 5

	for (let attempt = 0; ; attempt++) {
		try {
			db.exec('PRAGMA journal_mode = WAL')

			return
		} catch (error) {
			if (attempt >= 3 || !(error instanceof Error) || !('errcode' in error) || error.errcode !== SQLITE_BUSY) {
				throw error
			}

			Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25)
		}
	}
}

/**
 * Открывает SQLite с проверкой внешних ключей, включает WAL и применяет миграции.
 * Создаёт недостающие каталоги и файл с доступом для владельца. При ошибке подготовки закрывает соединение.
 *
 * @param path - Путь к файлу SQLite или `:memory:` для временной базы в памяти.
 * @param steps - Упорядоченная история схемы, по умолчанию из `migrations.ts`.
 * @returns Соединение, которое должен закрыть вызывающий код, и имена новых миграций.
 */
export function openDatabase(path = process.env.SQLITE_PATH || '.data/redmine.sqlite', steps: readonly Migration[] = migrations) {
	if (path !== ':memory:' && !existsSync(path)) {
		mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
		// В существующем каталоге новый файл тоже должен быть доступен только владельцу.
		closeSync(openSync(path, 'a', 0o600))
	}

	const db = new DatabaseSync(path, { enableForeignKeyConstraints: true, timeout: 5000 })

	try {
		enableWal(db)

		return { db, applied: migrate(db, steps) }
	} catch (error) {
		db.close()

		throw error
	}
}
