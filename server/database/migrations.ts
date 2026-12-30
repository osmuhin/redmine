// Применённые миграции не меняем. Новые добавляем в конец списка.
export const migrations = [
	{
		name: '001_users',
		sql: `
			CREATE TABLE users (
				id INTEGER PRIMARY KEY,
				redmine_user_id INTEGER NOT NULL UNIQUE CHECK (redmine_user_id > 0),
				yandex_id TEXT UNIQUE CHECK (length(trim(yandex_id)) > 0),
				yandex_prompted_at INTEGER,
				created_at INTEGER NOT NULL DEFAULT (unixepoch())
			) STRICT;

			CREATE TABLE user_settings (
				user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				section TEXT NOT NULL CHECK (length(trim(section)) > 0),
				value TEXT NOT NULL CHECK (json_valid(value) AND json_type(value) = 'object'),
				revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
				PRIMARY KEY (user_id, section)
			) STRICT;
		`
	},
	{
		name: '002_access',
		sql: `
			CREATE TABLE redmine_credentials (
				user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
				encrypted_data BLOB NOT NULL CHECK (length(encrypted_data) > 0),
				key_version INTEGER NOT NULL CHECK (key_version > 0),
				status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reauth_required'))
			) STRICT, WITHOUT ROWID;

			CREATE TABLE sessions (
				token_hash BLOB PRIMARY KEY CHECK (length(token_hash) > 0),
				user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				method TEXT NOT NULL CHECK (method IN ('redmine', 'yandex')),
				created_at INTEGER NOT NULL DEFAULT (unixepoch()),
				expires_at INTEGER NOT NULL CHECK (expires_at > created_at),
				encrypted_cookies BLOB CHECK (length(encrypted_cookies) > 0),
				key_version INTEGER CHECK (key_version > 0),
				CHECK ((encrypted_cookies IS NULL) = (key_version IS NULL))
			) STRICT;

			CREATE INDEX sessions_user ON sessions(user_id);
			CREATE INDEX sessions_expiry ON sessions(expires_at);
		`
	},
	{
		name: '003_time',
		sql: `
			CREATE TABLE timers (
				user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
				issue_id INTEGER NOT NULL CHECK (issue_id > 0),
				elapsed_seconds INTEGER NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0),
				started_at INTEGER
			) STRICT, WITHOUT ROWID;

			CREATE TABLE time_operations (
				user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
				operation_id TEXT NOT NULL CHECK (length(trim(operation_id)) > 0),
				request_hash BLOB NOT NULL CHECK (length(request_hash) > 0),
				status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'unknown', 'failed')),
				redmine_time_entry_id INTEGER CHECK (redmine_time_entry_id > 0),
				created_at INTEGER NOT NULL DEFAULT (unixepoch()),
				PRIMARY KEY (user_id, operation_id),
				CHECK ((status = 'confirmed') = (redmine_time_entry_id IS NOT NULL))
			) STRICT;
		`
	},
	{
		name: '004_yandex_flows',
		sql: `
			CREATE TABLE yandex_flows (
				token_hash BLOB PRIMARY KEY,
				state_hash BLOB,
				encrypted_data BLOB NOT NULL,
				expires_at INTEGER NOT NULL
			) STRICT, WITHOUT ROWID;

			CREATE INDEX yandex_expiry ON yandex_flows(expires_at);
		`
	}
]
