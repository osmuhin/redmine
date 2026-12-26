<template>
	<div class="ui-height-animation">
		<div
			class="ui-height-animation__viewport"
			:style="{
				height: height == null ? undefined : height + 'px',
				'--height-duration': Math.max(0, transitionDuration) + 'ms',
				'--height-delay': transitionDelay + 'ms',
				'--height-easing': transitionTimingFunction
			}"
		>
			<div class="ui-height-animation__content" ref="content">
				<slot />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">

withDefaults(defineProps<{
	transitionDuration?: number
	transitionDelay?: number
	transitionTimingFunction?: string
}>(), {
	transitionDuration: 250,
	transitionDelay: 0,
	transitionTimingFunction: 'ease'
})

const content = useTemplateRef('content')
const height = ref<number>()

let observer: ResizeObserver | undefined

onMounted(() => {
	if (!content.value || typeof ResizeObserver === 'undefined') return

	// Observe the natural content height, independently of the animated viewport.
	observer = new ResizeObserver(([entry]) => {
		if (entry) height.value = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height
	})

	observer.observe(content.value, { box: 'border-box' })
})

onBeforeUnmount(() => observer?.disconnect())

</script>

<style>

@layer components {
	.ui-height-animation__viewport {
		overflow: clip;
	}

	.ui-height-animation__content {
		display: flow-root;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-height-animation__viewport {
			transition: height var(--height-duration) var(--height-easing) var(--height-delay);
		}
	}
}

</style>
