import { computed, ref, shallowRef, watch, type Ref } from 'vue'

export interface SelectOption {
	id: string | number
	label: string
	disabled?: boolean
}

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

export function useSelectOptions<T extends SelectOption>(options: () => readonly T[], model: Ref<T['id'] | null>) {
	const query = ref('')
	const highlightedId = shallowRef<T['id'] | null>(null)

	const selected = computed(() => options().find(option => option.id === model.value))
	const items = computed(() => rankOptions(options(), query.value))
	const enabled = computed(() => items.value.filter(option => !option.disabled))
	const active = computed(() => enabled.value.find(option => option.id === highlightedId.value) ?? enabled.value[0])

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

	return { query, selected, items, active, resetSearch, highlight, move }
}
