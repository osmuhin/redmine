<template>
	<component class="ui-glass" :is="tag" :style="glassStyle">
		<slot />
	</component>
</template>

<script setup lang="ts">

export interface UiGlassProps {
	tag?: string
	glareAngle?: number
	glareIntensity?: number
	glareBreakpoints?: [number, number, number]
}

const props = withDefaults(defineProps<UiGlassProps>(), {
	tag: 'div',
	glareAngle: 10,
	glareIntensity: 1,
	glareBreakpoints: () => [5, 24, 5]
})

const glassStyle = computed(() => {
	const stops = props.glareBreakpoints.map(value => {
		const alpha = Math.min(100, Math.max(0, value * props.glareIntensity))

		return `color-mix(in srgb, var(--ui-glass-glare-color) ${alpha}%, transparent)`
	})

	return { '--glass-gradient': `linear-gradient(${props.glareAngle}deg, ${stops.join(', ')})` }
})

</script>

<style>

@layer components {
	.ui-glass {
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
		background: var(--glass-gradient);
		mask: linear-gradient(black 0 0) content-box, linear-gradient(black 0 0);
		mask-composite: exclude;
	}
}

</style>
