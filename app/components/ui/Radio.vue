<template>
	<label class="ui-radio" :class="props.class">
		<input
			class="sr-only"
			v-bind="$attrs"
			v-model="model"
			type="radio"
			:name
			:value
			:disabled
		/>

		<UiGlass class="ui-radio__indicator" tag="span" aria-hidden="true" />
		<span v-if="$slots.default"><slot /></span>
	</label>
</template>

<script setup lang="ts" generic="T extends string | number | boolean">

import type { ClassValue } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	class?: ClassValue
	name: string
	value: T
	disabled?: boolean
}>()

const model = defineModel<T | null | undefined>({ required: true })

</script>

<style>

@layer components {
	.ui-radio {
		display: inline-flex;
		align-items: flex-start;
		gap: 10px;
		padding-block: 6px;
		font-size: 13px;
		line-height: 20px;
		cursor: pointer;
		user-select: none;
	}

	.ui-radio__indicator {
		display: grid;
		place-items: center;
		flex: none;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background-color: var(--color-input);
		box-shadow: inset 0 0 0 1px var(--color-border-strong);
	}

	.ui-radio__indicator::before {
		content: "";
		width: 10px;
		height: 10px;
		border-radius: inherit;
		background-color: var(--color-on-accent);
		scale: 0;
	}

	.ui-radio input:checked + .ui-radio__indicator {
		background-color: var(--color-accent);
		box-shadow: none;

		&::before {
			scale: 1;
		}
	}

	.ui-radio input[aria-invalid="true"] + .ui-radio__indicator {
		box-shadow: inset 0 0 0 1px var(--color-danger);
	}

	.ui-radio input:focus-visible + .ui-radio__indicator {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}

	.ui-radio:has(input:disabled) {
		opacity: 0.4;
		cursor: not-allowed;
	}

	@media (hover: hover) {
		.ui-radio:hover input:enabled + .ui-radio__indicator {
			--glare-intensity: 2;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-radio__indicator {
			transition: background-color 150ms ease;
		}

		.ui-radio__indicator::before {
			transition: scale 180ms ease;
		}
	}
}

</style>
