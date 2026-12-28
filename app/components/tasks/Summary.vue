<template>
	<section aria-labelledby="task-title">
		<div class="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm leading-5 xl:gap-x-3">
			<TasksNumber class="font-bold" :id="task.id" />
			<TasksSelectors class="lg:order-last lg:w-full" />

			<span class="text-secondary lg:ml-auto sm:text-xs"><span class="xs:sr-only">Обновлена</span> 23 дек. в 10:24</span>
			<TasksActions class="lg:hidden" />

			<h1 class="w-full text-[32px] leading-[38px] font-bold text-pretty sm:text-2xl sm:leading-7" id="task-title">{{ task.title }}</h1>

			<div class="flex w-full flex-wrap items-center gap-2 text-secondary">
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

		<TasksTime />

		<h2 class="mb-4 text-xl leading-7 font-semibold sm:mb-3 sm:text-lg">Параметры</h2>

		<dl class="grid grid-cols-5 gap-5 lg:grid-cols-3 sm:grid-cols-2 sm:gap-3">
			<div v-for="field in fields" :key="field.label" :class="field.class">
				<dt class="mb-1 text-sm leading-5 text-secondary sm:text-[13px]">{{ field.label }}</dt>
				<dd class="font-semibold">{{ field.value }}</dd>
			</div>
		</dl>
	</section>
</template>

<script setup lang="ts">

import { task1842 as task } from '~/data/tasks'

const watchers = ['Мария Соколова', 'Иван Петров']

const fields = [
	{ label: 'Автор', value: task.author },
	{ label: 'Приоритет', value: 'Высокий', class: 'text-warning' },
	{ label: 'Категория', value: 'Авторизация', class: 'sm:order-1' },
	{ label: 'Начало', value: '21 дек. 2026' },
	{ label: 'Срок завершения', value: task.due },
	{ label: 'Версия', value: '2.8.0', class: 'sm:order-1' },
	{ label: 'Родительская задача', value: '—', class: 'sm:order-last sm:col-span-full' },
	{ label: 'Компонент', value: 'API Gateway', class: 'sm:order-1' },
	{ label: 'Окружение', value: 'Production', class: 'sm:order-1' }
]

</script>
