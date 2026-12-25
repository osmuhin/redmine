<template>
	<div
		class="ui-height"
		:style="{ '--duration': props.duration + 'ms', '--height': height === undefined ? 'auto' : height + 'px' }"
	>
		<div ref="content"><slot /></div>
	</div>
</template>

<script setup lang="ts">

const props = withDefaults(defineProps<{ duration?: number }>(), { duration: 250 })

const content = ref<HTMLElement>()
const height = ref<number>()

let observer: ResizeObserver

onMounted(() => {
	observer = new ResizeObserver(([entry]) => {
		if (entry) height.value = entry.contentRect.height
	})

	observer.observe(content.value!)
})

onBeforeUnmount(() => observer?.disconnect())

</script>
