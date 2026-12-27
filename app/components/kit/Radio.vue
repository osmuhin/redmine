<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="radio">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Радиокнопки
			<code class="text-xs font-normal text-muted">UiRadio</code>
		</h3>

		<div class="grid grid-cols-2 gap-6 sm:grid-cols-1">
			<fieldset class="flex flex-col items-start">
				<legend class="mb-2 text-sm text-secondary">Приоритет задачи</legend>

				<UiRadio v-for="item in priorities" v-model="priority" :key="item.id" name="priority" :value="item.id" :disabled="item.disabled">
					{{ item.label }}
				</UiRadio>

				<p class="mt-3 text-xs text-muted">ID приоритета · <output class="text-primary">{{ priority }}</output></p>
			</fieldset>

			<fieldset class="flex flex-col items-start">
				<legend class="mb-2 text-sm text-secondary">Кому отправить уведомление?</legend>

				<UiRadio
					v-for="(label, value) in recipients"
					v-model="recipient"
					:key="value"
					name="recipient"
					:value
					required
					:aria-invalid="!!recipientError"
					:aria-describedby="recipientError ? errorId : undefined"
				>
					{{ label }}
				</UiRadio>

				<UiValidationError :id="errorId" :error="recipientError" />

				<UiButton class="mt-2" size="sm" variant="text" :disabled="!recipient" @click="recipient = null">Сбросить выбор</UiButton>
			</fieldset>
		</div>
	</article>
</template>

<script setup lang="ts">

const priorities = [
	{ id: 1, label: 'Низкий' },
	{ id: 2, label: 'Обычный' },
	{ id: 3, label: 'Высокий' },
	{ id: 4, label: 'Срочный', disabled: true }
]

const recipients = {
	author: 'Автору задачи',
	assignee: 'Исполнителю',
	watchers: 'Всем наблюдателям'
}

const priority = ref(2)
const recipient = ref<keyof typeof recipients | null>(null)
const errorId = useId()

const recipientError = computed(() => recipient.value ? undefined : 'Выберите получателя')

</script>
