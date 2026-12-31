import assert from 'node:assert/strict'
import { test } from 'node:test'
import { reactive, ref } from 'vue'
import { useSelectItems } from '../app/composables/ui/useSelectItems.ts'

const people = [
	{ id: 0, label: 'Виктор Смирнов' },
	{ id: 1, label: 'Ольга Иртова', disabled: true },
	{ id: 2, label: 'Ирина Белова' },
	{ id: 3, label: 'Ирина Орлова' }
]

test('loading keeps the selected label and search query without offering stale options', () => {
	const options = reactive({ loading: true })
	const { query, selected, groups, active, move } = useSelectItems(() => [{ items: people }], ref(0), options)

	assert.equal(selected.value.label, 'Виктор Смирнов')
	assert.deepEqual(groups.value, [])
	move(1)
	assert.equal(active.value, undefined)

	query.value = 'Орлова'
	assert.deepEqual(groups.value, [])
	options.loading = false
	assert.equal(active.value.id, 3)
	assert.equal(groups.value[0].items.length, 1)
})

test('search ranks prefixes, words and substrings without reordering ties', () => {
	const { query, items, active } = useSelectItems(() => people, ref(null))

	query.value = ' ИР '
	assert.deepEqual(items.value.map(item => item.id), [2, 3, 1, 0])
	assert.equal(active.value.id, 2)

	query.value = ''
	assert.equal(items.value, people)
})

test('navigation skips disabled items, wraps and restores the selected id on reopen', () => {
	const { active, move, query, resetSearch, highlight } = useSelectItems(() => people, ref(0))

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

test('empty and disabled-only search results have no active item', () => {
	const { active, move, query } = useSelectItems(() => people, ref(null))

	for (const term of ['иртова', 'xyz']) {
		query.value = term
		move(1)
		assert.equal(active.value, undefined)
	}
})

test('groups skip empty sections and navigate across unnamed separators', () => {
	const source = [
		{ label: 'Рекомендуемые', items: people.slice(0, 2) },
		{ label: 'Пустая', items: [] },
		{ items: people.slice(2) }
	]

	const { groups, selected, active, resetSearch, move } = useSelectItems(() => source, ref(2))

	assert.deepEqual(groups.value.map(group => group.label), ['Рекомендуемые', undefined])
	resetSearch()
	assert.equal(selected.value.id, 2)
	move(-1)
	assert.equal(active.value.id, 0)
	move(1)
	assert.equal(active.value.id, 2)
})

test('search ranks across groups and clearing restores the original sections', () => {
	const source = [
		{ label: 'Рекомендуемые', items: people.slice(0, 2) },
		{ label: 'Другие сотрудники', items: people.slice(2) }
	]

	const { groups, query, active, selected } = useSelectItems(() => source, ref(0))

	query.value = 'Ир'
	assert.equal(groups.value.length, 1)
	assert.deepEqual(groups.value[0].items.map(item => item.id), [2, 3, 1, 0])
	assert.equal(active.value.id, 2)

	query.value = 'xyz'
	assert.equal(groups.value.length, 0)
	assert.equal(selected.value.id, 0)

	query.value = ' '
	assert.deepEqual(groups.value, source)
})

test('a group with its own id still exposes its children as selectable items', () => {
	const source = [{ id: 'team', label: 'Команда', items: people }]
	const { selected, items, groups } = useSelectItems(() => source, ref(0))

	assert.equal(selected.value, people[0])
	assert.deepEqual(items.value, people)
	assert.deepEqual(groups.value, source)
})

test('flat options can have their own items arrays', () => {
	const source = [{ id: 1, label: 'A', items: [] }, { id: 2, label: 'B', items: [] }]
	const mixed = [source[0], people[0]]

	assert.deepEqual(useSelectItems(() => mixed, ref(null)).groups.value, [{ items: mixed }])
	assert.deepEqual(useSelectItems(() => source, ref(1), { grouped: false }).groups.value, [{ items: source }])
	assert.deepEqual(useSelectItems(() => source, ref(1), { grouped: true }).groups.value, [])
})
