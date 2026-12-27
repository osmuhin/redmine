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

import { fieldProps, useFieldAttrs } from '~/composables/ui/useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps({
	...fieldProps,
	disabled: Boolean,
	indeterminate: Boolean
})

const model = defineModel<boolean | (string | number | boolean)[]>({ required: true })

const { fieldAttrs, errorId } = useFieldAttrs(props)

</script>

<style>

@layer components {
	.ui-checkbox {
		display: inline-flex;
		flex-direction: column;
	}

	.ui-checkbox > label {
		position: relative;
	}

	.ui-checkbox input {
		position: absolute;
		width: 20px;
		height: 20px;
		opacity: 0;
		cursor: inherit;
	}

	.ui-checkbox__box {
		border-radius: 4px;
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

	.ui-checkbox input:checked:not(:indeterminate) + .ui-checkbox__box .ui-checkbox__check {
		stroke-dashoffset: 0;

		@media (prefers-reduced-motion: no-preference) {
			transition: stroke-dashoffset 167ms cubic-bezier(0.37, 0, 0.63, 1) 50ms;
		}
	}
}

</style>
