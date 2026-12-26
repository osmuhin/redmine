<template>
	<component
		class="ui-glass"
		:is="tag"
		:style="{
			'--glare-angle': glareAngle == null ? undefined : glareAngle + 'deg',
			'--glare-intensity': glareIntensity
		}"
	>
		<slot />
	</component>
</template>

<script setup lang="ts">

import type { Component } from 'vue'

export interface UiGlassProps {
	tag?: string | Component
	glareAngle?: number
	glareIntensity?: number
}

withDefaults(defineProps<UiGlassProps>(), {
	tag: 'div'
})

</script>

<style>

@layer components {
	.ui-glass {
		--glare-angle: 10deg;
		--glare-intensity: 1;
		--ui-glass-glare-color: var(--color-white);
		--ui-glass-border-thickness: 1px;

		position: relative;
	}

	.ui-glass::after {
		content: "";
		position: absolute;
		inset: 0;
		padding: var(--ui-glass-border-thickness);
		border-radius: inherit;
		pointer-events: none;
		--edge: color-mix(in srgb, var(--ui-glass-glare-color) clamp(0%, 2% * var(--glare-intensity), 100%), transparent);
		--peak: color-mix(in srgb, var(--ui-glass-glare-color) clamp(0%, 24% * var(--glare-intensity), 100%), transparent);

		background: linear-gradient(var(--glare-angle), var(--edge), var(--peak), var(--edge));
		mask: linear-gradient(black 0 0) content-box, linear-gradient(black 0 0);
		mask-composite: exclude;
	}
}

</style>
