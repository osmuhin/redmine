<template>
	<label class="ui-switch" :class="props.class">
		<input class="sr-only" v-bind="$attrs" v-model="checked" type="checkbox" role="switch" :disabled />
		<UiGlass class="ui-switch__track" tag="span" :glare-angle="20" aria-hidden="true" />
		<slot />
	</label>
</template>

<script setup lang="ts">

import type { ClassValue } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	class?: ClassValue
	disabled?: boolean
}>()

const checked = defineModel<boolean>({ required: true })

</script>

<style>

@layer components {
	.ui-switch {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 32px;
		font-size: 13px;
		line-height: 20px;
		cursor: pointer;
		user-select: none;
	}

	.ui-switch__track {
		flex: none;
		width: 40px;
		height: 24px;
		border-radius: 9999px;
		background-color: color-mix(in srgb, var(--color-control), var(--color-muted) 35%);
	}

	.ui-switch__track::before {
		content: "";
		position: absolute;
		inset: 2px 18px 2px 2px;
		border-radius: inherit;
		background-color: var(--color-primary);
	}

	.ui-switch input:checked + .ui-switch__track {
		background-color: var(--color-accent);

		&::before {
			background-color: var(--color-on-accent);
			left: 18px;
			right: 2px;
		}
	}

	.ui-switch input:focus-visible + .ui-switch__track {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}

	.ui-switch:has(input:disabled) {
		opacity: 0.4;
		cursor: not-allowed;
	}

	@media (hover: hover) {
		.ui-switch:hover input:enabled + .ui-switch__track {
			--glare-intensity: 2;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-switch__track {
			transition: background-color 200ms ease;
		}

		.ui-switch__track::before {
			transition: left 200ms ease, right 200ms ease, background-color 200ms ease;
		}

		.ui-switch:active input:enabled + .ui-switch__track::before {
			transition-duration: 150ms, 150ms, 200ms;
		}

		.ui-switch:active input:enabled:not(:checked) + .ui-switch__track::before {
			right: 14px;
		}

		.ui-switch:active input:enabled:checked + .ui-switch__track::before {
			left: 14px;
		}
	}
}

</style>
