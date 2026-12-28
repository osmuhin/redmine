<template>
	<label class="ui-radio" :class="props.class">
		<input
			class="sr-only"
			v-bind="$attrs"
			type="radio"
			:name
			:value
			:checked="model === value"
			:disabled
			@change="model = value"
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
	.ui-radio__indicator {
		border-radius: 50%;
	}

	.ui-radio__indicator::before {
		content: "";
		width: 10px;
		height: 10px;
		border-radius: inherit;
		background-color: var(--color-on-accent);
		scale: 0;

		@media (prefers-reduced-motion: no-preference) {
			transition: scale 180ms ease;
		}
	}

	.ui-radio input:checked + .ui-radio__indicator::before {
		scale: 1;
	}
}

</style>
