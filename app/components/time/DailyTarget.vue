<template>
	<div class="time-target" :data-state="reached ? 'reached' : 'progress'">
		<Icon :name="reached ? 'heroicons:check-circle' : 'heroicons:clock'" size="18" />
		<strong>{{ timeLabel(minutes) }} / {{ timeLabel(target) }}</strong>
		<UiProgressLinear :value="(minutes / target) * 100" label="Дневная цель" />
	</div>
</template>

<script setup lang="ts">

const props = defineProps<{ minutes: number; target: number }>()

const reached = computed(() => props.minutes >= props.target)

</script>
