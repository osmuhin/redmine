import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeTaskError } from '../app/utils/taskError.ts'

test('При потере ответа на запись результат неизвестен, чтение можно повторить', () => {
	for (const cause of [undefined, new TypeError('fetch failed'), { statusCode: 502 }, { status: 408 }]) {
		const read = normalizeTaskError(cause, 'read')
		const write = normalizeTaskError(cause, 'write')

		assert.match(read, /открыть меню/)
		assert.match(write, /Неизвестно, сохранилось ли/)
	}
})

test('Известные ошибки дают безопасный текст тоста без деталей ответа Redmine', () => {
	for (const status of [400, 401, 403, 404, 409, 413, 422, 429]) {
		const message = normalizeTaskError({ status, message: 'raw Redmine error' }, 'write')

		assert.equal(message, normalizeTaskError({ statusCode: status }, 'read'))
		assert.doesNotMatch(message, /raw Redmine error/)
	}
})
