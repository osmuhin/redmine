<template>
	<TooltipRoot :delay-duration="delay" :disabled="disabled || !text">
		<TooltipTrigger as-child>
			<slot />
		</TooltipTrigger>

		<TooltipContent class="ui-tooltip" :as="UiGlass" :side :side-offset="8" :collision-padding="8">
			{{ text }}
		</TooltipContent>
	</TooltipRoot>
</template>

<script setup lang="ts">

import { TooltipContent, TooltipRoot, TooltipTrigger } from 'reka-ui'
import UiGlass from './Glass.vue'

defineProps<{
	text: string
	side?: 'top' | 'right' | 'bottom' | 'left'
	delay?: number
	disabled?: boolean
}>()

</script>

<style>

@layer components {
	.ui-tooltip {
		z-index: 50;
		max-width: min(280px, var(--reka-tooltip-content-available-width));
		padding: 7px 11px;
		border-radius: min(var(--ui-radius-sm), 16px);
		background: var(--color-control);
		color: var(--color-primary);
		box-shadow: 0 4px 16px #0005;
		font-size: 13px;
		line-height: 18px;
		overflow-wrap: anywhere;
		transform-origin: var(--reka-tooltip-content-transform-origin);

		@media (prefers-reduced-motion: no-preference) {
			animation: ui-tooltip-in 150ms ease-out;

			&[data-state="closed"] {
				animation: ui-tooltip-out 100ms ease-in forwards;
			}
		}
	}

	@keyframes ui-tooltip-in {
		from {
			opacity: 0;
			scale: .94;
		}
	}

	@keyframes ui-tooltip-out {
		to {
			opacity: 0;
			scale: .96;
		}
	}
}

</style>
