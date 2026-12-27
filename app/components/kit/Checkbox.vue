<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="checkbox">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Флажки
			<code class="text-xs font-normal text-muted">UiCheckbox</code>
		</h3>

		<div class="grid grid-cols-2 gap-6 sm:grid-cols-1">
			<div class="flex flex-col items-start">
				<h4 class="mb-2 text-sm text-secondary">Состояния</h4>
				<UiCheckbox v-model="notify">Получать уведомления</UiCheckbox>
				<UiCheckbox v-model="watch">Следить за задачей</UiCheckbox>
				<UiCheckbox :model-value="false" disabled>Недоступно</UiCheckbox>
				<UiCheckbox :model-value="true" disabled>Включено администратором</UiCheckbox>

				<UiCheckbox v-model="confirmed" :error="confirmed ? undefined : 'Подтвердите проверку перед закрытием'">
					Результат проверен
				</UiCheckbox>
			</div>

			<fieldset class="flex flex-col items-start">
				<legend class="mb-2 text-sm text-secondary">Выбрано задач · {{ selected.length }} из {{ tasks.length }}</legend>

				<UiCheckbox class="font-semibold" v-model="all" :indeterminate="selected.length > 0 && !all">Выбрать все</UiCheckbox>

				<div class="mt-2 flex w-full flex-col items-start border-t border-border pt-2">
					<UiCheckbox v-for="task in tasks" v-model="selected" :key="task.id" name="tasks" :value="task.id">
						<span class="mr-1 text-muted">#{{ task.id }}</span> {{ task.title }}
					</UiCheckbox>
				</div>
			</fieldset>
		</div>
	</article>
</template>

<script setup lang="ts">

const notify = ref(true)
const watch = ref(false)
const confirmed = ref(false)

const tasks = [
	{ id: 128, title: 'Обновить интерфейс' },
	{ id: 129, title: 'Проверить форму комментария' },
	{ id: 130, title: 'Настроить уведомления' }
]

const selected = ref([128])

const all = computed({
	get: () => selected.value.length === tasks.length,
	set: checked => {
		selected.value = checked ? tasks.map(task => task.id) : []
	}
})

</script>
