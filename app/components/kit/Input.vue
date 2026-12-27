<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="input">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Поля ввода
			<code class="text-xs font-normal text-muted">UiInput</code>
		</h3>

		<form class="grid grid-cols-2 items-start gap-5 sm:grid-cols-1" novalidate @submit.prevent>
			<UiInput id="issue-subject" v-model="subject" label="Тема задачи" placeholder="Например, обновить интерфейс" name="subject" />

			<UiInput v-model="search" ref="searchField" label="Поиск" placeholder="Номер или тема задачи">
				<template #before>
					<Icon name="heroicons:magnifying-glass" size="18" aria-hidden="true" />
				</template>

				<template #after>
					<UiClickable class="grid size-6 place-items-center rounded-full hover:bg-control" v-if="search" aria-label="Очистить поиск" @click="clearSearch">
						<Icon name="heroicons:x-mark" size="16" aria-hidden="true" />
					</UiClickable>
				</template>
			</UiInput>

			<UiInput v-model="progress" label="Готовность" type="number" min="0" max="100" step="any" :error="progressError">
				<template #after>%</template>
			</UiInput>

			<UiInput v-model="assignee" label="Исполнитель" placeholder="Имя пользователя" required :error="assignee.trim() ? undefined : 'Укажите исполнителя'" />

			<UiInput label="Проект" model-value="Redmine" readonly />
			<UiInput label="Версия" model-value="Не назначена" disabled />

			<UiInput class="col-span-full" v-model="comment" multiline label="Комментарий" placeholder="Добавьте подробности…" :min-height="100" :max-height="240" maxlength="500">
				<template #after>
					<span class="text-xs text-muted tabular-nums">{{ comment.length }}/500</span>
				</template>
			</UiInput>
		</form>
	</article>
</template>

<script setup lang="ts">

const subject = ref('')
const search = ref('Авторизация')
const progress = ref<number | ''>(50)
const assignee = ref('')
const comment = ref('')
const searchField = useTemplateRef('searchField')

const progressError = computed(() => {
	if (progress.value === '') return

	if (progress.value < 0 || progress.value > 100) return 'Введите число от 0 до 100'
})

function clearSearch() {
	search.value = ''
	searchField.value?.focus()
}

</script>
