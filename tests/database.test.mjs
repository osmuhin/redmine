import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import { openDatabase } from '../server/database/sqlite.ts'
import { migrations } from '../server/database/migrations.ts'

/** Возвращает путь во вложенном каталоге для проверки создания БД и регистрирует очистку после теста. */
function databasePath(t) {
	const dir = mkdtempSync(join(tmpdir(), 'redmine-db-'))

	t.after(() => rmSync(dir, { recursive: true, force: true }))

	return join(dir, 'nested', 'test.sqlite')
}

/** Создаёт SQLite в памяти с двумя пользователями и закрывает соединение после теста. */
function memoryDatabase(t) {
	const { db } = openDatabase(':memory:')

	t.after(() => db.close())
	db.exec('INSERT INTO users (redmine_user_id) VALUES (10), (20)')

	return db
}

test('concurrent migration commands apply the schema once on a new file', async t => {
	const path = databasePath(t)

	/** Запускает команду миграций в отдельном потоке и возвращает её вывод для проверки конкурентного старта. */
	async function run() {
		const worker = new Worker(new URL('../scripts/migrate.mjs', import.meta.url), {
			env: { SQLITE_PATH: path },
			stdout: true
		})

		let output = ''

		worker.stdout.setEncoding('utf8').on('data', chunk => { output += chunk })

		const [code] = await once(worker, 'exit')

		assert.equal(code, 0)

		return output
	}

	const results = await Promise.all(Array.from({ length: 4 }, run))

	for (const { name } of migrations) assert.equal(results.filter(output => output.includes(name)).length, 1)
})

test('upgrading an existing file preserves data and reopening skips applied migrations', t => {
	const path = databasePath(t)
	const first = openDatabase(path, migrations.slice(0, 1))

	if (process.platform !== 'win32') {
		assert.equal(statSync(path).mode & 0o077, 0)
	}

	assert.deepEqual(first.applied, [migrations[0].name])
	first.db.exec('INSERT INTO users (redmine_user_id) VALUES (42)')
	first.db.close()

	const next = openDatabase(path)

	assert.deepEqual(next.applied, migrations.slice(1).map(m => m.name))
	assert.equal(next.db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal')
	next.db.close()

	const { db, applied } = openDatabase(path)

	t.after(() => db.close())
	assert.deepEqual(applied, [])
	assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1)
	assert.equal(db.prepare('SELECT redmine_user_id FROM users').get().redmine_user_id, 42)
	assert.equal(db.prepare('SELECT count(*) AS n FROM schema_migrations').get().n, migrations.length)
	assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), [])
})

test('failed migrations leave no partial schema and changed history is rejected', t => {
	const path = databasePath(t)
	const extra = { name: 'extra', sql: 'CREATE TABLE partial (id INTEGER);' }
	const broken = { name: 'broken', sql: 'INVALID SQL;' }

	openDatabase(path).db.close()
	assert.throws(() => openDatabase(path, [...migrations, extra, broken]), /broken/)
	assert.throws(() => openDatabase(path, migrations.slice(0, 1)), /002_/)
	assert.throws(() => openDatabase(path, [{ ...migrations[0], sql: 'SELECT 1' }, ...migrations.slice(1)]), /001_/)

	const { db, applied } = openDatabase(path)

	t.after(() => db.close())
	assert.deepEqual(applied, [])
	assert.equal(db.prepare("SELECT name FROM sqlite_schema WHERE name = 'partial'").get(), undefined)
})

test('identities are unique and settings are JSON objects scoped to user and section', t => {
	const db = memoryDatabase(t)
	const add = db.prepare('INSERT INTO user_settings (user_id, section, value) VALUES (?, ?, ?)')

	assert.throws(() => db.exec('INSERT INTO users (redmine_user_id) VALUES (10)'), /UNIQUE/)
	db.exec("UPDATE users SET yandex_id = 'ya' WHERE id = 1")
	assert.throws(() => db.exec("UPDATE users SET yandex_id = 'ya' WHERE id = 2"), /UNIQUE/)
	assert.throws(() => add.run(3, 'tasks', '{}'), /FOREIGN KEY/)

	for (const value of ['not json', '[]', 'null', 'true']) {
		assert.throws(() => add.run(1, 'tasks', value), /CHECK/)
	}

	add.run(1, 'tasks', '{"pageSize":25}')
	add.run(2, 'tasks', '{}')
	add.run(1, 'time', '{}')
	assert.throws(() => add.run(1, 'tasks', '{}'), /UNIQUE/)

	const update = db.prepare("UPDATE user_settings SET value = ?, revision = revision + 1 WHERE user_id = 1 AND section = 'tasks' AND revision = ?")

	assert.equal(update.run('{"pageSize":50}', 1).changes, 1)
	assert.equal(update.run('{}', 1).changes, 0)
	assert.equal(update.run('{}', 2).changes, 1)
	db.exec('DELETE FROM users WHERE id = 1')
	assert.equal(db.prepare('SELECT user_id FROM user_settings').get().user_id, 2)
})

test('credentials are per user, sessions are per device and deletion cascades', t => {
	const db = memoryDatabase(t)
	const credentials = db.prepare('INSERT INTO redmine_credentials (user_id, encrypted_data, key_version) VALUES (1, ?, 1)')
	const session = db.prepare("INSERT INTO sessions (token_hash, user_id, method, expires_at) VALUES (?, 1, 'redmine', unixepoch() + 60)")

	assert.throws(() => credentials.run('plaintext'), /BLOB/)
	assert.throws(() => db.exec("INSERT INTO redmine_credentials (encrypted_data, key_version) VALUES (x'01', 1)"), /NOT NULL/)
	credentials.run(Buffer.from([1]))
	assert.throws(() => credentials.run(Buffer.from([2])), /UNIQUE/)
	session.run(Buffer.from([1]))
	session.run(Buffer.from([2]))
	assert.throws(() => session.run(Buffer.from([1])), /UNIQUE/)
	assert.throws(() => db.exec("UPDATE sessions SET encrypted_cookies = x'01'"), /CHECK/)
	assert.throws(() => db.exec("UPDATE sessions SET expires_at = created_at"), /CHECK/)
	db.exec("UPDATE sessions SET encrypted_cookies = x'01', key_version = 1")
	db.exec('DELETE FROM users WHERE id = 1')
	assert.equal(db.prepare('SELECT * FROM sessions').get(), undefined)
	assert.equal(db.prepare('SELECT * FROM redmine_credentials').get(), undefined)
})

test('upgrading to Yandex OAuth preserves password users and enforces unique browser tokens', t => {
	const path = databasePath(t)
	const old = openDatabase(path, migrations.slice(0, 3))

	old.db.exec('INSERT INTO users (redmine_user_id) VALUES (42)')
	old.db.close()

	const { db } = openDatabase(path)

	t.after(() => db.close())
	assert.equal(db.prepare('SELECT redmine_user_id FROM users').get().redmine_user_id, 42)

	const sql = "INSERT INTO yandex_flows (token_hash, encrypted_data, expires_at) VALUES (x'01', x'02', unixepoch() + 60)"

	db.exec(sql)
	assert.throws(() => db.exec(sql), /UNIQUE/)
})

test('one timer per user and one result per time operation', t => {
	const db = memoryDatabase(t)
	const timer = db.prepare('INSERT INTO timers (user_id, issue_id, elapsed_seconds) VALUES (1, ?, ?)')
	const record = db.prepare("INSERT INTO time_operations (user_id, operation_id, request_hash) VALUES (?, 'op', x'01')")

	assert.throws(() => timer.run(12, -1), /CHECK/)
	assert.throws(() => db.exec('INSERT INTO timers (issue_id) VALUES (12)'), /NOT NULL/)
	timer.run(12, 0)
	assert.throws(() => timer.run(15, 0), /UNIQUE/)
	record.run(1)
	record.run(2)
	assert.throws(() => record.run(1), /UNIQUE/)
	assert.throws(() => db.exec("UPDATE time_operations SET status = 'confirmed'"), /CHECK/)
	db.exec("UPDATE time_operations SET status = 'confirmed', redmine_time_entry_id = 9 WHERE user_id = 1")
	assert.equal(db.prepare('SELECT status FROM time_operations WHERE user_id = 2').get().status, 'pending')
})
