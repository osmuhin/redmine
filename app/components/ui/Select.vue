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

		<div class="ui-select__panel" :id="panelId" ref="panel" popover="auto" :inert="!open" @beforetoggle="onToggle">
			<UiInput
				class="ui-select__search"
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
				@keydown="onKeydown"
			/>

			<div :id="listId" role="listbox" :aria-label="label">
				<div
					class="ui-select__group"
					v-for="(group, index) in groups"
					:key="index"
					:role="group.label ? 'group' : 'presentation'"
					:aria-label="group.label"
				>
					<p class="px-2.5 py-2 text-xs font-medium text-muted" v-if="group.label" aria-hidden="true">{{ group.label }}</p>

					<div
						v-for="option in group.options"
						:id="optionId(option)"
						:key="option.id"
						role="option"
						:data-active="option === active"
						:aria-disabled="option.disabled"
						:aria-selected="option.id === model"
						@mousedown.prevent
						@pointermove="highlight(option)"
						@click="choose(option)"
					>
						<slot name="option" :option>{{ option.label }}</slot>
						<Icon class="ml-auto shrink-0" v-if="option.id === model" name="heroicons:check" size="16" aria-hidden="true" />
					</div>
				</div>
			</div>

			<p class="p-3 text-muted" v-if="!groups.length" role="status">Ничего не найдено</p>
		</div>

		<UiHeightAnimation>
			<UiReveal>
				<p class="mt-1.5 text-xs leading-4 text-danger" v-if="error" :id="fieldId + '-error'" role="alert">{{ error }}</p>
			</UiReveal>
		</UiHeightAnimation>
	</div>
</template>

<script setup lang="ts" generic="Option extends SelectOption">

import type { ButtonHTMLAttributes, ClassValue } from 'vue'
import type { SelectOption, SelectOptions } from '~/composables/ui/useSelectOptions'
import { useSelectMenu } from '~/composables/ui/useSelectMenu'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
	class?: ClassValue
	id?: string
	name?: string
	label: string
	options: SelectOptions<Option>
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

const { open, query, selected, groups, active, activeId, optionId, highlight, choose, onToggle, onKeydown } = useSelectMenu(props, model, {
	trigger,
	panel,
	search,
	listId
})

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
		overflow-y: auto;
		overscroll-behavior: contain;
		margin: 6px 0;
		padding: 8px;
		border: 1px solid var(--color-border);
		border-radius: min(var(--ui-radius-base), 20px);
		background: var(--color-raised);
		color: var(--color-body);
		box-shadow: 0 12px 32px #0006;
		font-size: 14px;
		line-height: 20px;

		@media (prefers-reduced-motion: no-preference) {
			--select-open-duration: 240ms;
			--tilt: 7deg;

			transform-origin: top center;
			transform: perspective(800px) rotateX(var(--tilt)) scale(.975, .94);
			opacity: 0;
			transition:
				opacity 120ms ease-in,
				transform 120ms ease-in,
				display 120ms allow-discrete,
				overlay 120ms allow-discrete;

			&[data-above] {
				--tilt: -7deg;

				transform-origin: bottom center;
			}

			&[data-closing] {
				display: block;
				z-index: 10;
			}

			&:popover-open {
				transform: none;
				opacity: 1;
				transition: opacity 140ms ease-out, transform var(--select-open-duration) cubic-bezier(.22, .9, .32, 1.36);

				@starting-style {
					transform: perspective(800px) rotateX(var(--tilt)) scale(.96, .9);
					opacity: 0;
				}
			}
		}

		&:has(> .ui-select__search) {
			scroll-padding-top: 56px;
		}

		& > .ui-select__search {
			position: sticky;
			top: 0;
			z-index: 1;
			margin-bottom: 8px;

			& > .ui-input__box {
				border-radius: 999999px;
				background-color: var(--color-input);
			}
		}

		&:popover-open > .ui-select__search > .ui-input__box {
			background-color: color-mix(in srgb, var(--color-input) 60%, transparent);
			backdrop-filter: blur(16px) saturate(160%);

			@media (prefers-reduced-motion: no-preference) {
				animation: ui-select-glass 100ms ease-out var(--select-open-duration) backwards;
			}
		}

		& .ui-select__group + .ui-select__group {
			margin-top: 6px;
			padding-top: 6px;
			border-top: 1px solid var(--color-border);
		}

		& [role="option"] {
			display: flex;
			align-items: center;
			gap: 8px;
			padding: 10px;
			border-radius: min(var(--ui-radius-sm), 14px);
			cursor: pointer;
			overflow-wrap: anywhere;
		}

		& [role="option"][data-active="true"] {
			background: var(--color-control);
			outline: 1px solid var(--color-accent);
			outline-offset: -1px;

			@media (forced-colors: active) {
				outline: 2px solid Highlight;
				outline-offset: -2px;
			}
		}

		& [role="option"][aria-selected="true"] {
			color: var(--color-accent);
		}

		& [role="option"][aria-disabled="true"] {
			opacity: .45;
			cursor: not-allowed;
		}
	}

	@keyframes ui-select-glass {
		from {
			background-color: var(--color-input);
		}
	}
}

</style>
