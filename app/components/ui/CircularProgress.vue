<template>
	<svg class="ui-circular" viewBox="0 0 40 40" role="progressbar" :aria-label="label" :aria-valuenow="percent">
		<circle cx="20" cy="20" r="17" />
		<circle cx="20" cy="20" r="17" pathLength="100" :stroke-dasharray="percent + ' 100'" />
	</svg>
</template>

<script setup lang="ts">

const props = defineProps<{ value: number; label: string }>()

const percent = computed(() => Math.min(100, Math.max(0, props.value)))

</script>
