<template>
	<section aria-labelledby="task-title">
		<div class="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm leading-5 xl:gap-x-3">
			<TasksNumber class="font-bold" :id="task.id" />

			<template v-if="issue">
				<TasksStatus :status="issue.status" />
				<span class="text-secondary">{{ issue.type }}</span>

				<span class="flex items-center gap-2 font-semibold text-body lg:order-last lg:w-full">
					<UiAvatar class="size-6 bg-accent-soft text-[10px] text-link" v-if="issue.assignee" :name="issue.assignee" aria-hidden="true" />
					<span class="font-normal text-secondary">Назначена</span>
					{{ issue.assignee || 'Никому' }}
				</span>

				<UiBadge class="text-warning" v-if="issue.private">Приватная</UiBadge>
			</template>

			<TasksSelectors class="lg:order-last lg:w-full" v-else />

			<span class="text-secondary lg:ml-auto sm:text-xs"><span class="xs:sr-only">Обновлена</span> {{ issue ? taskDate(issue.updatedOn) : '23 дек. в 10:24' }}</span>
			<TasksActions class="lg:hidden" v-if="!issue" />

			<h1 class="w-full text-[32px] leading-[38px] font-bold text-pretty sm:text-2xl sm:leading-7" id="task-title">{{ task.title }}</h1>

			<div class="flex w-full flex-wrap items-center gap-2 text-secondary" v-if="issue && issue.watchers.length">
				<span class="mr-2">Наблюдатели</span>

				<span class="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-control pr-3 pl-1 font-medium text-body" v-for="(name, index) in issue.watchers" :key="index">
					<UiAvatar class="size-6 bg-info/20 text-info" :name aria-hidden="true" />{{ name }}
				</span>
			</div>

			<div class="flex w-full flex-wrap items-center gap-2 text-secondary" v-else-if="!issue">
				<span class="mr-2">Наблюдатели</span>

				<div class="flex flex-wrap items-center gap-2 sm:order-last sm:w-full sm:gap-1.5 xs:gap-1">
					<UiClickable class="flex min-h-8 items-center gap-1.5 rounded-full bg-control pr-2 pl-1 font-medium text-body sm:gap-1 sm:text-xs xs:px-1.5" v-for="name in watchers" :key="name" :aria-label="'Убрать из наблюдателей: ' + name">
						<UiAvatar class="size-6 text-[10px] sm:size-5 xs:hidden" :class="{ 'bg-info/20 text-info': name === 'Иван Петров' }" :name aria-hidden="true" />
						{{ name }}
						<Icon class="text-secondary" name="heroicons:x-mark" size="14" aria-hidden="true" />
					</UiClickable>
				</div>

				<UiButton class="rounded-full text-sm" variant="accent" icon="plus" size="sm" aria-label="Добавить наблюдателя" />

				<UiButton class="px-2 text-sm sm:ml-auto sm:pr-0" variant="text" size="sm">Следить</UiButton>
			</div>
		</div>

		<TasksTime :issue />

		<h2 class="mb-4 text-xl leading-7 font-semibold sm:mb-3 sm:text-lg">Параметры</h2>

		<dl class="grid grid-cols-5 gap-5 lg:grid-cols-3 sm:grid-cols-2 sm:gap-3">
			<div class="min-w-0" v-for="(field, index) in fields" :key="index" :class="field.class">
				<dt class="mb-1 text-sm leading-5 text-secondary sm:text-[13px]">{{ field.label }}</dt>

				<dd class="font-semibold">
					<NuxtLink class="text-link hover:underline" v-if="field.to" :to="field.to">{{ field.value }}</NuxtLink>
					<template v-else>{{ field.value || '—' }}</template>
				</dd>
			</div>
		</dl>

		<TasksProjectResources :description="issue?.projectDescription ?? demoProjectResources" />
	</section>
</template>

<script setup lang="ts">

import type { IssueDetails } from '#shared/types/issue'
import { demoProjectResources, task1842 } from '~/data/tasks'
import { taskDate } from '~/utils/taskPreview'

const props = defineProps<{ issue?: IssueDetails }>()

const task = computed(() => props.issue ?? task1842)

const watchers = ['Мария Соколова', 'Иван Петров']

const demoFields = [
	{ label: 'Автор', value: task1842.author },
	{ label: 'Приоритет', value: 'Высокий', class: 'text-warning' },
	{ label: 'Категория', value: 'Авторизация', class: 'sm:order-1' },
	{ label: 'Начало', value: '21 дек. 2026' },
	{ label: 'Срок завершения', value: task1842.due },
	{ label: 'Версия', value: '2.8.0', class: 'sm:order-1' },
	{ label: 'Родительская задача', value: '—', class: 'sm:order-last sm:col-span-full' },
	{ label: 'Компонент', value: 'API Gateway', class: 'sm:order-1' },
	{ label: 'Окружение', value: 'Production', class: 'sm:order-1' }
]

type Field = { label: string; value?: string | null; class?: string; to?: string }

const fields = computed<Field[]>(() => {
	const issue = props.issue

	if (!issue) {
		return demoFields
	}

	return [
		{ label: 'Автор', value: issue.author },
		{ label: 'Приоритет', value: issue.priority },
		{ label: 'Категория', value: issue.category },
		{ label: 'Начало', value: taskDate(issue.startDate) },
		{ label: 'Срок завершения', value: taskDate(issue.dueDate) },
		{ label: 'Версия', value: issue.version },
		{ label: 'Родительская задача', value: issue.parentId ? '#' + issue.parentId : '—', to: issue.parentId ? '/tasks/' + issue.parentId : undefined },
		...issue.customFields.map(field => ({ label: field.name, value: field.value }))
	]
})

</script>
