<template>
	<DropdownMenuRoot :modal="false">
		<!-- При нажатии UiClickable меняет масштаб, а границы обёртки остаются на месте. -->
		<span class="inline-flex" ref="anchor">
			<DropdownMenuTrigger as-child>
				<slot />
			</DropdownMenuTrigger>
		</span>

		<DropdownMenuContent class="ui-dropdown" :reference="anchor ?? undefined" :align :side-offset="6" :collision-padding="8">
			<template v-for="(item, index) in items" :key="item.id">
				<DropdownMenuSeparator class="my-1.5 h-px bg-border" v-if="index && item.separator" />

				<DropdownMenuItem as-child :disabled="item.disabled" @select="emit('select', item)">
					<UiClickable class="ui-dropdown__item" :class="{ 'text-danger': item.danger }" :disabled="item.disabled">
						<Icon class="shrink-0" v-if="item.icon" :name="item.icon.includes(':') ? item.icon : 'heroicons:' + item.icon" size="17" aria-hidden="true" />
						{{ item.label }}
					</UiClickable>
				</DropdownMenuItem>
			</template>
		</DropdownMenuContent>
	</DropdownMenuRoot>
</template>

<script lang="ts">

export interface DropdownItem {
	id: string | number
	label: string
	icon?: string
	disabled?: boolean
	danger?: boolean
	separator?: boolean
}

</script>

<script setup lang="ts" generic="Item extends DropdownItem">

import { DropdownMenuContent, DropdownMenuItem, DropdownMenuRoot, DropdownMenuSeparator, DropdownMenuTrigger } from 'reka-ui'

withDefaults(defineProps<{
	items: readonly Item[]
	align?: 'start' | 'center' | 'end'
}>(), {
	align: 'start'
})

const emit = defineEmits<{ select: [item: Item] }>()

const anchor = useTemplateRef('anchor')

</script>

<style>

@layer components {
	.ui-dropdown {
		z-index: 50;
		width: max-content;
		min-width: min(200px, var(--reka-dropdown-menu-content-available-width));
		max-width: min(320px, var(--reka-dropdown-menu-content-available-width));
		max-height: var(--reka-dropdown-menu-content-available-height);
		padding: 6px;
		outline: none;

		@media (prefers-reduced-motion: no-preference) {
			animation: ui-dropdown-in var(--popover-open), ui-dropdown-fade var(--popover-fade);

			&[data-state="closed"] {
				animation: ui-dropdown-out var(--popover-close-duration) ease-in forwards;
			}
		}
	}

	.ui-dropdown__item.ui-clickable {
		gap: 10px;
		padding: 9px 10px;
		font-size: 14px;
		line-height: 18px;

		@media (forced-colors: none) {
			&[data-highlighted] {
				outline: none;
			}
		}
	}

	@keyframes ui-dropdown-in {
		from {
			transform: var(--popover-from);
		}
	}

	@keyframes ui-dropdown-fade {
		from {
			opacity: 0;
		}
	}

	@keyframes ui-dropdown-out {
		to {
			opacity: 0;
			transform: var(--popover-to);
		}
	}
}

</style>
