<template>
	<div class="ui-select ui-popover-anchor min-w-0" :class="props.class">
		<label class="ui-field-label" :for="fieldAttrs.id">{{ label }}</label>

		<UiGlass class="ui-field ui-select__box" :glare-angle="7">
			<button
				v-bind="{ ...$attrs, ...fieldAttrs }"
				ref="trigger"
				type="button"
				role="combobox"
				:disabled
				:popovertarget="panelId"
				:aria-expanded="open"
				:aria-controls="listId"
				:aria-activedescendant="searchable ? undefined : activeId"
				@keydown="onKeydown"
			>
				<slot v-if="selected" name="selected" :item="selected">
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

		<UiPopover class="ui-select__panel" :id="panelId" ref="popover" @update:open="onOpenChange" @toggle="onToggle">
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

			<div :id="listId" role="listbox" :aria-label="label" :aria-busy="loading">
				<div
					class="ui-select__group"
					v-for="(group, index) in groups"
					:key="index"
					:role="group.label ? 'group' : 'presentation'"
					:aria-label="group.label"
				>
					<p class="px-2.5 py-2 text-xs font-medium text-muted" v-if="group.label" aria-hidden="true">{{ group.label }}</p>

					<UiClickable
						v-for="item in group.items"
						:id="itemId(item)"
						:key="item.id"
						role="option"
						tabindex="-1"
						:data-active="item === active"
						:aria-disabled="item.disabled"
						:aria-selected="item.id === model"
						@mousedown.prevent
						@pointermove="highlight(item)"
						@click="choose(item)"
					>
						<slot name="item" :item>{{ item.label }}</slot>
						<Icon class="ml-auto shrink-0" v-if="item.id === model" name="heroicons:check" size="16" aria-hidden="true" />
					</UiClickable>
				</div>
			</div>

			<p class="flex items-center justify-center gap-2 p-3 text-sm text-secondary" v-if="open && loading" role="status">
				<UiSpinner class="size-4" aria-hidden="true" />
				Идёт загрузка…
			</p>

			<p class="p-3 text-muted" v-else-if="open && !groups.length && emptyLabel" role="status">{{ emptyLabel }}</p>
		</UiPopover>

		<UiValidationError :id="errorId" :error />
	</div>
</template>

<script setup lang="ts" generic="Item extends SelectItem">

import type { PropType } from 'vue'
import { fieldProps, useFieldAttrs } from '~/composables/ui/useFieldAttrs'
import type { SelectItem, SelectItems } from '~/composables/ui/useSelectItems'
import { useSelectMenu } from '~/composables/ui/useSelectMenu'

defineOptions({ inheritAttrs: false })

const props = defineProps({
	...fieldProps,
	name: String,
	label: { type: String, required: true },
	items: { type: Array as PropType<SelectItems<Item>>, required: true },
	grouped: { type: Boolean, default: undefined },
	disabled: Boolean,
	loading: Boolean,
	searchable: Boolean,
	clearable: Boolean,
	placeholder: { type: String, default: 'Не выбрано' },
	emptyLabel: { type: String, default: 'Ничего не найдено' },
	searchLabel: { type: String, default: 'Поиск' }
})

const emit = defineEmits<{ 'update:open': [shown: boolean] }>()
const model = defineModel<Item['id'] | null>({ required: true })

const { fieldAttrs, errorId } = useFieldAttrs(props)

const uid = useId()
const panelId = uid + '-panel'
const listId = uid + '-list'

const trigger = useTemplateRef('trigger')
const popover = useTemplateRef('popover')

const panel = computed(() => popover.value?.element ?? null)

const search = useTemplateRef('search')

const { open, query, selected, groups, active, activeId, itemId, highlight, choose, resetSearch, onToggle, onKeydown } = useSelectMenu(props, model, {
	trigger,
	panel,
	search,
	listId
})

// Сбрасываем запрос до открытия. К моменту события toggle пользователь уже мог начать ввод.
function onOpenChange(shown: boolean) {
	if (shown) resetSearch()

	emit('update:open', shown)
}

</script>

<style>

@layer components {
	.ui-select__box {
		& > [role="combobox"] {
			display: flex;
			align-items: center;
			min-height: 40px;
			gap: 8px;
			padding: 3px 14px;
			border-radius: inherit;
			font-size: 14px;
			line-height: 20px;
			cursor: pointer;
		}

		&:has(.ui-select__clear) > button:first-child {
			padding-right: 46px;
		}
	}

	.ui-select__clear {
		position: absolute;
		top: 50%;
		right: 12px;
		translate: 0 -50%;
	}

	.ui-select__panel {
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
			}
		}

		&:popover-open > .ui-select__search > .ui-input__box {
			background-color: color-mix(in srgb, var(--color-input) 60%, transparent);
			backdrop-filter: blur(16px) saturate(160%);

			@media (prefers-reduced-motion: no-preference) {
				animation: ui-select-glass 100ms ease-out var(--popover-open-duration) backwards;
			}
		}

		& .ui-select__group + .ui-select__group {
			margin-top: 6px;
			padding-top: 6px;
			border-top: 1px solid var(--color-border);
		}

		& [role="option"] {
			gap: 8px;
			padding: 10px;
		}

		@media (forced-colors: none) {
			& [role="option"][data-active="true"] {
				outline: 1px solid var(--color-accent);
				outline-offset: -1px;
			}
		}

		& [role="option"][aria-selected="true"] {
			color: var(--color-accent);
		}
	}

	@keyframes ui-select-glass {
		from {
			background-color: var(--color-input);
		}
	}
}

</style>
