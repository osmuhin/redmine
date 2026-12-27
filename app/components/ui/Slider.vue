<template>
	<input class="ui-slider" v-model.number="value" type="range" />
</template>

<script setup lang="ts">

const value = defineModel<number>({ required: true })

</script>

<style>

@layer components {
	.ui-slider {
		width: 100%;
		min-width: 0;
		height: 24px;
		accent-color: var(--color-accent);
		color-scheme: dark;
		cursor: pointer;

		&:focus-visible {
			outline: 2px solid var(--color-accent);
			outline-offset: 2px;
			border-radius: var(--ui-radius-sm);
		}

		&:disabled {
			opacity: .45;
			cursor: not-allowed;
		}
	}
}

</style>
