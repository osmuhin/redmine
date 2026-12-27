import { computed, ref, shallowRef, watch, type Ref } from 'vue'

export interface SelectOption {
	id: string | number
	label: string
	disabled?: boolean
}

interface SelectGroup<T> {
	id?: string | number
	/** Без заголовка между соседними группами остаётся только разделитель. */
	label?: string
	options: readonly T[]
}

export type SelectOptions<T> = readonly SelectGroup<T>[] | readonly T[]

function isGrouped<T extends SelectOption>(options: SelectOptions<T>): options is readonly SelectGroup<T>[] {
	const first = options[0]

	return !!first && 'options' in first && Array.isArray(first.options)
}

/**
 * Приоритет совпадений от большего к меньшему — начало строки, начало слова, часть слова.
 * При равном приоритете сохраняем исходный порядок вариантов.
 */
function rankOptions<T extends SelectOption>(options: readonly T[], query: string) {
	const term = query.trim().toLowerCase()

	if (!term) return options

	const prefixes: T[] = []
	const wordStarts: T[] = []
	const partials: T[] = []

	for (const option of options) {
		const label = option.label.toLowerCase()

		if (label.startsWith(term)) prefixes.push(option)
		else if (label.includes(' ' + term)) wordStarts.push(option)
		else if (label.includes(term)) partials.push(option)
	}

	return [...prefixes, ...wordStarts, ...partials]
}

/** Формирует список для отображения и управляет подсветкой без изменения выбранного значения. */
export function useSelectOptions<T extends SelectOption>(options: () => SelectOptions<T>, model: Ref<T['id'] | null>) {
	const query = ref('')
	const highlightedId = shallowRef<T['id'] | null>(null)

	const all = computed(() => {
		const source = options()

		return isGrouped(source) ? source.flatMap(group => group.options) : source
	})

	// Выбранный вариант должен оставаться в поле, даже если его нет в результатах поиска.
	const selected = computed(() => all.value.find(option => option.id === model.value))
	const items = computed(() => rankOptions(all.value, query.value))

	// При поиске объединяем группы, чтобы совпадения в начале строки из любой группы шли первыми.
	const groups = computed<readonly SelectGroup<T>[]>(() => {
		const source = options()

		if (!query.value.trim() && isGrouped(source)) return source.filter(group => group.options.length)

		return items.value.length ? [{ options: items.value }] : []
	})

	// Стрелки перемещают подсветку сквозь границы групп, пропуская недоступные пункты.
	const enabled = computed(() => items.value.filter(option => !option.disabled))
	const active = computed(() => enabled.value.find(option => option.id === highlightedId.value) ?? enabled.value[0])

	// Сброс должен завершиться до того, как resetSearch восстановит подсветку выбранного пункта.
	watch(query, () => { highlightedId.value = null }, { flush: 'sync' })

	function resetSearch() {
		query.value = ''
		highlightedId.value = model.value
	}

	function highlight(option: T) {
		if (!option.disabled) highlightedId.value = option.id
	}

	function move(step: 1 | -1) {
		if (!active.value) return

		const choices = enabled.value
		const index = (choices.indexOf(active.value) + step + choices.length) % choices.length

		highlight(choices[index]!)
	}

	return { query, selected, items, groups, active, resetSearch, highlight, move }
}
