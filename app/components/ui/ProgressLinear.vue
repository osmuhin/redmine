<template>
	<div class="ui-linear" role="progressbar" :aria-label="label" :aria-valuenow="percent">
		<i :style="{ width: percent + '%' }" />
	</div>
</template>

<script setup lang="ts">

const props = defineProps<{ value: number; label: string }>()

const percent = computed(() => Math.min(100, Math.max(0, props.value)))

</script>
