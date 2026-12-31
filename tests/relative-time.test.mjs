import assert from 'node:assert/strict'
import { test } from 'node:test'
import { relativeTime } from '../app/utils/relativeTime.ts'

test('Russian relative labels change on exact second and minute boundaries', () => {
	const start = new Date(2026, 2, 12, 11, 23, 0, 123).getTime()

	for (const [seconds, text, next] of [
		[0, '1 секунду назад', 2],
		[1, '1 секунду назад', 2],
		[2, '2 секунды назад', 3],
		[11, '11 секунд назад', 12],
		[21, '21 секунду назад', 22],
		[59, '59 секунд назад', 60],
		[60, '1 минуту назад', 120],
		[120, '2 минуты назад', 180],
		[660, '11 минут назад', 720],
		[3540, '59 минут назад', 3600]
	]) {
		assert.deepEqual(relativeTime(new Date(start).toISOString(), start + seconds * 1000 + 500), {
			text, nextUpdate: start + next * 1000
		})
	}

	assert.equal(relativeTime(start, start + 3600000).text, 'Сегодня в 11:23')
})

test('calendar labels follow local midnight and New Year', () => {
	const now = new Date(2026, 2, 13, 12).getTime()
	const midnight = new Date(2026, 2, 14).getTime()

	assert.deepEqual(relativeTime(new Date(2026, 2, 13, 8, 4), now), { text: 'Сегодня в 08:04', nextUpdate: midnight })
	assert.deepEqual(relativeTime(new Date(2026, 2, 12, 22, 30), now), { text: 'Вчера в 22:30', nextUpdate: midnight })
	assert.equal(relativeTime('2026-02-12T12:34', now).text, '12 февраля в 12:34')
	assert.equal(relativeTime('2023-03-12T12:20', now).text, '12 марта 2023 г., в 12:20')
	assert.equal(relativeTime('2025-12-31T23:59', new Date(2026, 0, 1).getTime()).text, '1 минуту назад')
	assert.equal(relativeTime('2025-12-31T22:30', new Date(2026, 0, 1).getTime()).text, 'Вчера в 22:30')

	for (const value of [null, undefined, 'invalid']) {
		assert.equal(relativeTime(value, now).text, '—')
	}
})
