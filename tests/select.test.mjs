import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ref } from 'vue'
import { useSelectOptions } from '../app/composables/ui/useSelectOptions.ts'

const people = [
	{ id: 0, label: 'Виктор Смирнов' },
	{ id: 1, label: 'Ольга Иртова', disabled: true },
	{ id: 2, label: 'Ирина Белова' },
	{ id: 3, label: 'Ирина Орлова' }
]

test('search ranks prefixes, words and substrings without reordering ties', () => {
	const { query, items, active } = useSelectOptions(() => people, ref(null))

	query.value = ' ИР '
	assert.deepEqual(items.value.map(item => item.id), [2, 3, 1, 0])
	assert.equal(active.value.id, 2)

	query.value = ''
	assert.equal(items.value, people)
})

test('navigation skips disabled options, wraps and restores the selected id on reopen', () => {
	const { active, move, query, resetSearch, highlight } = useSelectOptions(() => people, ref(0))

	move(1)
	assert.equal(active.value.id, 2)
	highlight(people[1])
	assert.equal(active.value.id, 2)
	move(-1)
	assert.equal(active.value.id, 0)
	move(-1)
	assert.equal(active.value.id, 3)

	query.value = 'ир'
	assert.equal(active.value.id, 2)
	resetSearch()
	assert.equal(query.value, '')
	assert.equal(active.value.id, 0)
})

test('empty and disabled-only search results have no active option', () => {
	const { active, move, query } = useSelectOptions(() => people, ref(null))

	for (const term of ['иртова', 'xyz']) {
		query.value = term
		move(1)
		assert.equal(active.value, undefined)
	}
})
