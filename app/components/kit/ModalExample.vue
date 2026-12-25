<template>
	<article class="kit-card">
		<h2>
			Модальное окно
			<small>UiModal</small>
		</h2>

		<UiButton data-testid="open-modal" variant="accent" @click="show = true">Открыть диалог</UiButton>

		<UiModal v-model="show" title="Выбор проекта">
			<UiSelect
				v-model="choice"
				label="Проект"
				data-testid="modal-select"
				:options="[{ id: '1', label: 'Корпоративный портал' }]"
			/>

			<template #footer><UiButton @click="show = false">Готово</UiButton></template>
		</UiModal>
	</article>
</template>

<script setup lang="ts">

const show = ref(false)
const choice = ref<string | null>(null)

</script>
