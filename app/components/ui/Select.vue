<template>
	<div class="ui-select" ref="root" @keydown="keys">
		<UiLabel :for="uid">{{ label }}</UiLabel>

		<div class="ui-picker">
			<button
				class="ui-box ui-glass"
				v-bind="$attrs"
				:id="uid"
				ref="trigger"
				:disabled
				type="button"
				role="combobox"
				:aria-expanded="open"
				:aria-controls="uid + '-list'"
				:aria-activedescendant="active"
				@click="open ? close() : show()"
			>
				<span>{{ selected?.label ?? 'Не выбрано' }}</span>
				<Icon name="heroicons:chevron-down" />
			</button>

			<button
				class="ui-clear"
				v-if="clearable && selected"
				:disabled
				type="button"
				aria-label="Очистить"
				:data-testid="$attrs['data-testid'] ? $attrs['data-testid'] + '-clear' : undefined"
				@click="clear"
			>
				<Icon name="heroicons:x-mark" />
			</button>
		</div>

		<div class="ui-popup" ref="panel" popover="manual">
			<input
				class="ui-box ui-glass"
				v-if="searchable"
				v-model="query"
				ref="search"
				type="search"
				:aria-label="searchLabel ?? 'Поиск'"
				:data-testid="$attrs['data-testid'] ? $attrs['data-testid'] + '-search' : undefined"
				:placeholder="searchLabel ?? 'Поиск'"
				role="combobox"
				:aria-expanded="open"
				:aria-controls="uid + '-list'"
				:aria-activedescendant="active"
			/>

			<ul role="listbox" :aria-label="label" :id="uid + '-list'">
				<li
					v-for="(option, i) in items"
					:id="uid + '-' + i"
					:key="option.id"
					role="option"
					:class="{ highlight: i === index }"
					:aria-disabled="option.disabled"
					:aria-selected="model === option.id"
					@mousedown.prevent
					@click="choose(option)"
				>
					<slot name="option" :option>{{ option.label }}</slot>
					<Icon v-if="model === option.id" name="heroicons:check" />
				</li>
			</ul>

			<p v-if="!items.length" data-testid="empty-options" role="status">Ничего не найдено</p>
		</div>
	</div>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	label: string
	options: Option[]
	disabled?: boolean
	searchable?: boolean
	clearable?: boolean
	searchLabel?: string
}>()

const model = defineModel<string | null>({ required: true })

const { root, trigger, panel, open, close } = usePopup()

watch(
	() => props.disabled,
	(disabled) => {
		if (disabled && open.value) close(false)
	}
)

const uid = useId()
const search = ref<HTMLInputElement>()
const query = ref('')
const index = ref(-1)

const selected = computed(() => props.options.find((o) => o.id === model.value))

const items = computed(() =>
	props.options.filter((o) => o.label.toLowerCase().includes(query.value.trim().toLowerCase()))
)

const active = computed(() => (open.value && index.value >= 0 ? uid + '-' + index.value : undefined))

watch(query, () => {
	index.value = items.value.findIndex((o) => !o.disabled)
})

watch(index, async () => {
	await nextTick()

	if (active.value) document.getElementById(active.value)?.scrollIntoView({ block: 'nearest' })
})

async function show() {
	query.value = ''
	open.value = true
	await nextTick()
	index.value = items.value.findIndex((o) => !o.disabled && o.id === model.value)
	await nextTick()
	search.value?.focus()
}

function choose(item?: Option) {
	if (item && !item.disabled) {
		model.value = item.id
		close()
	}
}

function keys(e: KeyboardEvent) {
	if (props.disabled) return

	if (e.key === 'Escape' && open.value) {
		e.preventDefault()
		e.stopPropagation()
		close()

		return
	}

	if (e.key === 'Enter' && open.value) {
		e.preventDefault()
		choose(items.value[index.value])

		return
	}

	if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return

	e.preventDefault()

	if (!open.value) {
		show()

		return
	}

	const dir = e.key === 'ArrowDown' ? 1 : -1
	const n = items.value.length

	for (let i = 1; i <= n; i++) {
		const j = ((index.value < 0 && dir < 0 ? 0 : index.value) + i * dir + n) % n

		if (!items.value[j]?.disabled) {
			index.value = j
			break
		}
	}
}

function clear() {
	model.value = null
	close()
}

</script>
