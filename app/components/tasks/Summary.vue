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

		<div v-for="(group, position) in groups" :key="group.title" :class="{ 'mt-5 border-t border-border pt-5 sm:mt-4 sm:pt-4': position }">
			<h2 class="mb-4 text-xl leading-7 font-semibold sm:mb-3 sm:text-lg">{{ group.title }}</h2>

			<dl class="grid grid-cols-5 gap-5 lg:grid-cols-3 sm:grid-cols-2 sm:gap-3">
				<div class="min-w-0" v-for="(field, index) in group.fields" :key="index" :class="field.class">
					<dt class="mb-1 text-sm leading-5 text-secondary sm:text-[13px]">{{ field.label }}</dt>

					<dd class="font-semibold">
						<span class="relative mr-2 inline-block size-2 rounded-full align-middle" v-if="field.dot" :class="field.dot" aria-hidden="true">
							<svg class="scent absolute bottom-full left-0 h-2.5 w-2 text-brown" v-if="field.dot === 'bg-brown'" viewBox="0 0 8 10" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
								<path d="M2 9C4.5 7 0 5.5 2 3.5" />
								<path d="M5.5 7.5C8.5 5 3.5 3.5 6 1" />
							</svg>
						</span>

						<a class="text-link hover:underline" v-if="field.href" :href="field.href" target="_blank" rel="noopener noreferrer">{{ field.value }}</a>
						<NuxtLink class="text-link hover:underline" v-else-if="field.to" :to="field.to">{{ field.value }}</NuxtLink>
						<template v-else>{{ field.value || '—' }}</template>
					</dd>
				</div>
			</dl>
		</div>
	</section>
</template>

<script setup lang="ts">

import type { IssueDetails } from '#shared/types/issue'
import { demoProjectResources, task1842 } from '~/data/tasks'
import { clientTypeDot, projectResources } from '~/utils/projectResources'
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

type Field = { label: string; value?: string | null; class?: string; to?: string; href?: string; dot?: string }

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

const groups = computed(() => {
	const sections = [{ title: 'Параметры', fields: fields.value }]
	const resources = projectResources(props.issue?.projectDescription ?? demoProjectResources)

	if (resources.length) {
		sections.push({
			title: 'Ресурсы проекта',
			fields: resources.map(field => field.label === 'Тип клиента' ? { ...field, dot: clientTypeDot(field.value) } : field)
		})
	}

	return sections
})

</script>

<style scoped>

@media (prefers-reduced-motion: no-preference) {
	.scent path {
		transform-origin: center bottom;
		animation: rise 1.8s linear infinite;
	}

	.scent path:last-child {
		animation-delay: -0.8s;
	}
}

@keyframes rise {
	0% {
		opacity: 0;
		transform: translateY(2px) scaleY(0.6);
	}

	25%, 60% {
		opacity: 1;
	}

	100% {
		opacity: 0;
		transform: translateY(-2px);
	}
}

</style>
