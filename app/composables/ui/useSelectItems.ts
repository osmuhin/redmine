import { computed, ref, shallowRef, watch, type Ref } from 'vue'

export interface SelectItem {
	id: string | number
	label: string
	disabled?: boolean
}

interface SelectGroup<T> {
	id?: string | number
	/** Без заголовка между соседними группами остаётся только разделитель. */
	label?: string
	items: readonly T[]
}

export type SelectItems<T> = readonly SelectGroup<T>[] | readonly T[]

function isGrouped<T extends SelectItem>(items: SelectItems<T>, grouped?: boolean): items is readonly SelectGroup<T>[] {
	if (grouped !== undefined) return grouped
	if (!items.length) return false

	return items.every(item => 'items' in item && Array.isArray(item.items))
}

/**
 * Приоритет совпадений от большего к меньшему — начало строки, начало слова, часть слова.
 * При равном приоритете сохраняем исходный порядок вариантов.
 */
function rankItems<T extends SelectItem>(items: readonly T[], query: string) {
	const term = query.trim().toLowerCase()

	if (!term) return items

	const prefixes: T[] = []
	const wordStarts: T[] = []
	const partials: T[] = []

	for (const item of items) {
		const label = item.label.toLowerCase()

		if (label.startsWith(term)) prefixes.push(item)
		else if (label.includes(' ' + term)) wordStarts.push(item)
		else if (label.includes(term)) partials.push(item)
	}

	return [...prefixes, ...wordStarts, ...partials]
}

/** Формирует список для отображения и управляет подсветкой без изменения выбранного значения. */
export function useSelectItems<T extends SelectItem>(
	getItems: () => SelectItems<T>,
	model: Ref<T['id'] | null>,
	options: { grouped?: boolean; loading?: boolean } = {}
) {
	const query = ref('')
	const highlightedId = shallowRef<T['id'] | null>(null)

	const all = computed(() => {
		const source = getItems()

		return isGrouped(source, options.grouped) ? source.flatMap(group => group.items) : source
	})

	// Выбранный вариант должен оставаться в поле, даже если его нет в результатах поиска.
	const selected = computed(() => all.value.find(item => item.id === model.value))
	const items = computed(() => options.loading ? [] : rankItems(all.value, query.value))

	// При поиске объединяем группы, чтобы совпадения в начале строки из любой группы шли первыми.
	const groups = computed<readonly SelectGroup<T>[]>(() => {
		if (!items.value.length) return []

		const source = getItems()

		if (!query.value.trim() && isGrouped(source, options.grouped)) return source.filter(group => group.items.length)

		return [{ items: items.value }]
	})

	// Стрелки перемещают подсветку сквозь границы групп, пропуская недоступные пункты.
	const enabled = computed(() => items.value.filter(item => !item.disabled))
	const active = computed(() => enabled.value.find(item => item.id === highlightedId.value) ?? enabled.value[0])

	// Сброс должен завершиться до того, как resetSearch восстановит подсветку выбранного пункта.
	watch(query, () => { highlightedId.value = null }, { flush: 'sync' })

	function resetSearch() {
		query.value = ''
		highlightedId.value = model.value
	}

	function highlight(item: T) {
		if (!item.disabled) highlightedId.value = item.id
	}

	function move(step: 1 | -1) {
		if (!active.value) return

		const choices = enabled.value
		const index = (choices.indexOf(active.value) + step + choices.length) % choices.length

		highlight(choices[index]!)
	}

	return { query, selected, items, groups, enabled, active, resetSearch, highlight, move }
}
