<template>
	<div class="time-missing" v-if="minutes > 0">
		<Icon name="heroicons:exclamation-circle" size="18" />
		Не учтено {{ timeLabel(minutes) }} за прошлые дни
		<UiButton variant="text" @click="$emit('log')">Записать</UiButton>
	</div>
</template>

<script setup lang="ts">

defineProps<{ minutes: number }>()
defineEmits<{ log: [] }>()

</script>
