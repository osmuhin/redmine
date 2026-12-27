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
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 6px;
		border: 1px solid var(--color-border);
		border-radius: min(var(--ui-radius-base), 20px);
		outline: none;
		background: var(--color-raised);
		color: var(--color-body);
		box-shadow: 0 12px 32px #0006;

		@media (prefers-reduced-motion: no-preference) {
			--tilt: 7deg;

			transform-origin: top center;
			animation: ui-dropdown-in 240ms cubic-bezier(.22, .9, .32, 1.36), ui-dropdown-fade 140ms ease-out;

			&[data-side="top"] {
				--tilt: -7deg;

				transform-origin: bottom center;
			}

			&[data-state="closed"] {
				animation: ui-dropdown-out 120ms ease-in forwards;
			}
		}
	}

	.ui-dropdown__item.ui-clickable {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 10px;
		padding: 9px 10px;
		border-radius: min(var(--ui-radius-sm), 14px);
		font-size: 14px;
		line-height: 18px;
		overflow-wrap: anywhere;
		text-align: start;

		&[data-highlighted] {
			outline: none;
			background: var(--color-control);

			@media (forced-colors: active) {
				outline: 2px solid Highlight;
				outline-offset: -2px;
			}
		}

		&[data-disabled] {
			opacity: .45;
		}
	}

	@keyframes ui-dropdown-in {
		from {
			transform: perspective(800px) rotateX(var(--tilt)) scale(.96, .9);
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
			transform: perspective(800px) rotateX(var(--tilt)) scale(.975, .94);
		}
	}
}

</style>
