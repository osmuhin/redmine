<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="validation">
		<h3 class="mb-2 flex items-center justify-between gap-2 font-semibold">
			Валидация формы
			<code class="text-xs font-normal text-muted">useAppForm</code>
		</h3>

		<p class="mb-5 text-sm leading-5 text-muted">Нажмите «Проверить». После первой проверки ошибки обновляются при вводе.</p>

		<form class="grid grid-cols-2 items-start gap-5 sm:grid-cols-1" novalidate @submit="submit" @reset.prevent="handleReset">
			<UiInput v-model="subject" v-bind="subjectProps" label="Тема задачи" placeholder="Например, обновить интерфейс" required />
			<UiSelect v-model="assignee" v-bind="assigneeProps" label="Исполнитель" :options="people" clearable aria-required="true" />

			<div class="col-span-full flex gap-2">
				<UiButton type="submit" :loading="isSubmitting">Проверить</UiButton>
				<UiButton type="reset" variant="text">Сбросить</UiButton>
			</div>
		</form>
	</article>
</template>

<script setup lang="ts">

import { toTypedSchema } from '@vee-validate/yup'
import { useToastManager } from 'reka-ui'
import { number, object, string, type InferType } from 'yup'

const people = [
	{ id: 0, label: 'Анна Волкова' },
	{ id: 1, label: 'Ирина Белова' },
	{ id: 2, label: 'Ольга Морозова' }
]

const toast = useToastManager()

const schema = object({
	subject: string().trim().required('Укажите тему задачи').min(3, 'Введите хотя бы 3 символа'),
	assignee: number().required('Выберите исполнителя')
})

type Fields = { subject: string; assignee: number | null }

const { defineField, handleSubmit, handleReset, isSubmitting } = useAppForm<Fields, InferType<typeof schema>>({
	initialValues: { subject: '', assignee: null },
	validationSchema: toTypedSchema(schema)
})

const [subject, subjectProps] = defineField('subject')
const [assignee, assigneeProps] = defineField('assignee')

const submit = handleSubmit(values => {
	toast.add({ status: 'success', title: 'Форма заполнена верно', description: values.subject })
})

</script>
