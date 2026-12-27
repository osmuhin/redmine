<template>
	<div class="ui-select" :class="props.class">
		<label :for="fieldId">{{ label }}</label>

		<UiGlass class="ui-select__box" :glare-angle="7">
			<button
				v-bind="$attrs"
				:id="fieldId"
				ref="trigger"
				type="button"
				role="combobox"
				:disabled
				:popovertarget="panelId"
				:aria-expanded="open"
				:aria-controls="listId"
				:aria-activedescendant="searchable ? undefined : activeId"
				:aria-invalid="error ? true : ariaInvalid"
				:aria-describedby="describedBy"
				@keydown="onKeydown"
			>
				<slot v-if="selected" name="selected" :option="selected">
					<span class="truncate">{{ selected.label }}</span>
				</slot>

				<span class="truncate text-muted" v-else>{{ placeholder }}</span>
				<Icon class="ml-auto shrink-0 text-secondary" name="heroicons:chevron-down" size="18" aria-hidden="true" />
			</button>

			<UiClickable
				class="ui-select__clear grid size-6 place-items-center rounded-full text-secondary hover:bg-control"
				v-if="clearable && selected"
				:disabled
				:aria-label="'Очистить поле «' + label + '»'"
				@click="choose(null)"
			>
				<Icon name="heroicons:x-mark" size="16" aria-hidden="true" />
			</UiClickable>
		</UiGlass>

		<input v-if="name" type="hidden" :name :value="model" :disabled />

		<div class="ui-select__panel" :id="panelId" ref="panel" popover="auto" @beforetoggle="onToggle">
			<UiInput
				class="mb-2"
				v-if="searchable"
				v-model="query"
				ref="search"
				role="combobox"
				autocomplete="off"
				:aria-label="searchLabel"
				:placeholder="searchLabel"
				:aria-expanded="open"
				:aria-controls="listId"
				:aria-activedescendant="activeId"
				aria-autocomplete="list"
				@update:model-value="highlight = null"
				@keydown="onKeydown"
			/>

			<ul :id="listId" role="listbox" :aria-label="label">
				<li
					v-for="(option, index) in items"
					:id="listId + '-' + index"
					:key="option.id"
					role="option"
					:data-active="option === active"
					:aria-disabled="option.disabled"
					:aria-selected="option.id === model"
					@mousedown.prevent
					@pointermove="!option.disabled && (highlight = option.id)"
					@click="choose(option)"
				>
					<slot name="option" :option>{{ option.label }}</slot>
					<Icon class="ml-auto shrink-0" v-if="option.id === model" name="heroicons:check" size="16" aria-hidden="true" />
				</li>
			</ul>

			<p class="p-3 text-muted" v-if="!items.length" role="status">Ничего не найдено</p>
		</div>

		<UiHeightAnimation>
			<UiReveal>
				<p class="mt-1.5 text-xs leading-4 text-danger" v-if="error" :id="fieldId + '-error'" role="alert">{{ error }}</p>
			</UiReveal>
		</UiHeightAnimation>
	</div>
</template>

<script setup lang="ts" generic="Option extends { id: string | number; label: string; disabled?: boolean }">

import type { ButtonHTMLAttributes, ClassValue } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
	class?: ClassValue
	id?: string
	name?: string
	label: string
	options: readonly Option[]
	disabled?: boolean
	searchable?: boolean
	clearable?: boolean
	placeholder?: string
	searchLabel?: string
	error?: string
	ariaInvalid?: ButtonHTMLAttributes['aria-invalid']
	ariaDescribedby?: string
}>(), {
	placeholder: 'Не выбрано',
	searchLabel: 'Поиск'
})

const model = defineModel<Option['id'] | null>({ required: true })

const uid = useId()

const fieldId = computed(() => props.id ?? uid)
const describedBy = computed(() => [props.ariaDescribedby, props.error && fieldId.value + '-error'].filter(Boolean).join(' ') || undefined)

const panelId = uid + '-panel'
const listId = uid + '-list'

const trigger = useTemplateRef('trigger')
const panel = useTemplateRef('panel')
const search = useTemplateRef('search')
const open = ref(false)
const query = ref('')
const highlight = shallowRef<Option['id'] | null>(null)

const selected = computed(() => props.options.find(option => option.id === model.value))

const items = computed(() => {
	const term = query.value.trim().toLowerCase()

	return term ? props.options.filter(option => option.label.toLowerCase().includes(term)) : props.options
})

const enabled = computed(() => items.value.filter(option => !option.disabled))
const active = computed(() => enabled.value.find(option => option.id === highlight.value) ?? enabled.value[0])
const activeId = computed(() => open.value && active.value ? listId + '-' + items.value.indexOf(active.value) : undefined)

function onToggle(event: ToggleEvent) {
	open.value = event.newState === 'open'

	if (open.value) {
		query.value = ''
		highlight.value = model.value
	}
}

function choose(option: Option | null) {
	if (props.disabled || option?.disabled) return

	model.value = option?.id ?? null
	panel.value?.hidePopover()
	trigger.value?.focus({ preventScroll: true })
}

function onKeydown(event: KeyboardEvent) {
	if (event.isComposing || props.disabled) return

	const { key } = event

	if (key === 'Tab' && open.value) {
		panel.value?.hidePopover()

		return
	}

	if (key === 'Escape' && open.value) {
		event.preventDefault()
		event.stopPropagation()
		panel.value?.hidePopover()
		trigger.value?.focus({ preventScroll: true })

		return
	}

	if (open.value && (key === 'Enter' || (key === ' ' && !props.searchable))) {
		event.preventDefault()

		if (active.value) choose(active.value)

		return
	}

	if (key !== 'ArrowDown' && key !== 'ArrowUp') return

	event.preventDefault()

	if (!open.value) {
		trigger.value?.click()

		return
	}

	const options = enabled.value

	if (!active.value) return

	const step = key === 'ArrowDown' ? 1 : -1
	const index = (options.indexOf(active.value) + step + options.length) % options.length

	highlight.value = options[index]!.id
}

watch(() => props.disabled, disabled => {
	if (disabled && open.value) panel.value?.hidePopover()
})

watch(open, shown => {
	if (shown) search.value?.focus()
}, { flush: 'post' })

watch([activeId, items], ([id]) => {
	if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}, { flush: 'post' })

</script>

<style>

@layer components {
	.ui-select {
		anchor-scope: --select;
		anchor-name: --select;
		min-width: 0;
	}

	.ui-select > label {
		display: block;
		margin-bottom: 6px;
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
	}

	.ui-select__box {
		--ui-select-focus-color: var(--color-accent);
		--ui-select-focus-ring: var(--color-accent-soft);

		border-radius: var(--ui-radius-base);
		background: var(--color-input);
		box-shadow: inset 0 0 0 1px var(--color-border);

		& > [role="combobox"] {
			display: flex;
			align-items: center;
			width: 100%;
			min-height: 40px;
			gap: 8px;
			padding: 3px 14px;
			border-radius: inherit;
			outline: none;
			font-size: 14px;
			line-height: 20px;
			cursor: pointer;
		}

		&:has(.ui-select__clear) > button:first-child {
			padding-right: 46px;
		}

		&:has(:disabled) {
			opacity: .45;
		}

		& > :disabled {
			cursor: not-allowed;
		}

		&:has([aria-invalid="true"]) {
			--ui-select-focus-color: var(--color-danger);
			--ui-select-focus-ring: color-mix(in srgb, var(--color-danger) 50%, var(--color-panel));
			--ui-glass-glare-color: var(--color-danger);

			box-shadow: inset 0 0 0 1px var(--color-danger);
		}

		&:has(> [role="combobox"]:is(:focus, [aria-expanded="true"])) {
			box-shadow: inset 0 0 0 1px var(--ui-select-focus-color), 0 0 0 3px var(--ui-select-focus-ring);

			@media (forced-colors: active) {
				outline: 2px solid Highlight;
				outline-offset: 2px;
			}
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: box-shadow 150ms ease;
		}

		& .iconify {
			pointer-events: none;
		}
	}

	.ui-select__clear {
		position: absolute;
		top: 50%;
		right: 12px;
		translate: 0 -50%;
	}

	.ui-select__panel {
		position: fixed;
		inset: auto;
		position-anchor: --select;
		position-area: bottom center;
		position-try-fallbacks: flip-block;
		position-try-order: most-height;
		width: anchor-size(width);
		max-width: calc(100vw - 16px);
		max-height: min(320px, 100% - 14px);
		margin: 6px 0;
		padding: 8px;
		border: 1px solid var(--color-border);
		border-radius: min(var(--ui-radius-base), 20px);
		background: var(--color-raised);
		color: var(--color-body);
		box-shadow: 0 12px 32px #0006;
		font-size: 14px;
		line-height: 20px;

		&:popover-open {
			display: flex;
			flex-direction: column;
		}

		& > ul {
			overflow-y: auto;
			overscroll-behavior: contain;
		}

		& li {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 10px;
			border-radius: min(var(--ui-radius-sm), 14px);
			cursor: pointer;
			overflow-wrap: anywhere;
		}

		& li[data-active="true"] {
			background: var(--color-control);
			outline: 1px solid var(--color-accent);
			outline-offset: -1px;

			@media (forced-colors: active) {
				outline: 2px solid Highlight;
				outline-offset: -2px;
			}
		}

		& li[aria-selected="true"] {
			color: var(--color-accent);
		}

		& li[aria-disabled="true"] {
			opacity: .45;
			cursor: not-allowed;
		}
	}
}

</style>
