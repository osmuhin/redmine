import { existsSync } from 'node:fs'
import { openDatabase } from '../server/database/sqlite.ts'

if (existsSync('.env')) {
	process.loadEnvFile()
}

const { db, applied } = openDatabase()

db.close()

console.log(applied.length ? `Применены миграции SQLite — ${applied.join(', ')}` : 'Схема SQLite актуальна')
