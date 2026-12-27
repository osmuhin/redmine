<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="calendar">
		<header class="mb-2 flex items-center justify-between">
			<h3 class="font-semibold">Календарь</h3>
			<code class="text-xs text-muted">UiDatePicker</code>
		</header>

		<p class="mb-5 text-sm leading-5 text-muted">Введите дату без разделителей или откройте календарь через Alt + ↓. Кнопки − и + меняют время на 15 минут.</p>

		<div class="grid grid-cols-2 items-start gap-5 sm:grid-cols-1">
			<div>
				<UiDatePicker v-model="start" label="Дата начала" name="start_date" :disabled="locked" />
				<code class="mt-1.5 block text-xs text-muted">{{ start || 'null' }}</code>
			</div>

			<div>
				<UiDatePicker v-model="deadline" label="Срок выполнения" name="due_date" :disabled="locked" time :error="deadline ? undefined : 'Укажите срок выполнения'" />
				<code class="mt-1.5 block text-xs text-muted">{{ deadline || 'null' }}</code>
			</div>
		</div>

		<UiCheckbox class="mt-5" v-model="locked">Заблокировать выбор дат</UiCheckbox>
	</article>
</template>

<script setup lang="ts">

const start = ref<string | null>('2024-01-31')
const deadline = ref<string | null>('2024-01-31T14:30:00')
const locked = ref(false)

</script>
