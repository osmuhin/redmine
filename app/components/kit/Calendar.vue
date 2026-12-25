<template>
	<article class="kit-card kit-stack" data-testid="calendar">
		<h2>
			Календарь
			<small>UiDatePicker</small>
		</h2>

		<UiDatePicker v-model="date" :disabled="locked" label="Дата" data-testid="date" />
		<UiCheckbox v-model="locked" data-testid="date-lock">Заблокировать дату</UiCheckbox>
	</article>
</template>

<script setup lang="ts">

const date = ref<string | null>('2024-01-31')
const locked = ref(false)

</script>
