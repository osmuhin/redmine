<template>
	<article class="kit-card kit-stack">
		<h2>
			Список
			<small>UiSelect</small>
		</h2>

		<UiSelect v-model="choice" :disabled="locked" data-testid="choice" label="Этап" :options clearable />
		<output data-testid="choice-value">{{ options.find((o) => o.id === choice)?.label ?? 'Не выбрано' }}</output>
		<UiCheckbox v-model="locked" data-testid="choice-lock">Заблокировать выбор</UiCheckbox>
	</article>
</template>

<script setup lang="ts">

const options = [
	{ id: '1', label: 'Первый' },
	{ id: '2', label: 'Второй', disabled: true },
	{ id: '3', label: 'Третий' }
]

const choice = ref<string | null>('1')
const locked = ref(false)

</script>
