<template>
	<div class="ui-checkbox" :class="props.class">
		<label>
			<input
				v-bind="{ ...$attrs, ...fieldAttrs }"
				v-model="model"
				type="checkbox"
				:disabled
				:indeterminate.prop="indeterminate"
			/>

			<UiGlass class="ui-checkbox__box" tag="span" aria-hidden="true">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
					<path class="ui-checkbox__check" d="M4.6 13.09 8.81 17.3 19.4 6.71" pathLength="1" />
					<path v-if="indeterminate" d="M5 12h14" />
				</svg>
			</UiGlass>

			<span v-if="$slots.default"><slot /></span>
		</label>

		<UiValidationError :id="errorId" :error />
	</div>
</template>

<script setup lang="ts">

import type { AriaAttributes, ClassValue } from 'vue'
import { useFieldAttrs } from '~/composables/ui/useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	class?: ClassValue
	id?: string
	disabled?: boolean
	indeterminate?: boolean
	error?: string
	ariaInvalid?: AriaAttributes['aria-invalid']
	ariaDescribedby?: string
}>()

const model = defineModel<boolean | (string | number | boolean)[]>({ required: true })

const { fieldAttrs, errorId } = useFieldAttrs(props)

</script>

<style>

@layer components {
	.ui-checkbox {
		display: inline-flex;
		flex-direction: column;
		font-size: 13px;
		line-height: 20px;
	}

	.ui-checkbox label {
		display: inline-flex;
		position: relative;
		align-items: flex-start;
		gap: 10px;
		padding-block: 6px;
		cursor: pointer;
	}

	.ui-checkbox input {
		position: absolute;
		width: 20px;
		height: 20px;
		opacity: 0;
		cursor: inherit;
	}

	.ui-checkbox__box {
		display: grid;
		place-items: center;
		flex: none;
		width: 20px;
		height: 20px;
		border-radius: calc(var(--ui-radius-sm) / 2);
		background: var(--color-input);
		box-shadow: inset 0 0 0 1px var(--color-border-strong);
		color: var(--color-on-accent);
		pointer-events: none;

		& svg {
			width: 17px;
		}
	}

	.ui-checkbox__check {
		stroke-dasharray: 1 1.2;
		stroke-dashoffset: 1.1;
	}

	.ui-checkbox input:is(:checked, :indeterminate) + .ui-checkbox__box {
		background: var(--color-accent);
		box-shadow: none;
	}

	.ui-checkbox input:checked:not(:indeterminate) + .ui-checkbox__box .ui-checkbox__check {
		stroke-dashoffset: 0;
	}

	.ui-checkbox input[aria-invalid="true"] + .ui-checkbox__box {
		box-shadow: inset 0 0 0 1px var(--color-danger);
	}

	.ui-checkbox input:focus-visible + .ui-checkbox__box {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}

	.ui-checkbox label:has(input:disabled) {
		cursor: not-allowed;
		opacity: 0.4;
	}

	@media (hover: hover) {
		.ui-checkbox label:hover input:enabled + .ui-checkbox__box {
			--glare-intensity: 2;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-checkbox__box {
			transition: background-color 150ms ease;
		}

		.ui-checkbox input:checked:not(:indeterminate) + .ui-checkbox__box .ui-checkbox__check {
			transition: stroke-dashoffset 167ms cubic-bezier(0.37, 0, 0.63, 1) 50ms;
		}
	}
}

</style>
