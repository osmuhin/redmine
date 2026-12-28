<template>
	<div>
		<WorkspaceHeader />

		<main>
			<div class="mt-[26px] mb-5 flex min-h-12 items-center gap-3 sm:mb-4 sm:flex-wrap sm:gap-y-3.5">
				<h1 class="text-[32px] leading-[38px] font-bold sm:text-[28px] sm:leading-[34px]" id="my-tasks">Мои задачи</h1>
				<UiBadge class="text-[15px] text-body sm:ml-auto">{{ primaryTasks.length + secondaryTasks.length }}</UiBadge>
				<UiButton class="ml-auto min-w-[146px] text-[15px] [--button-bg:#e8e8e8] [--button-fg:var(--color-panel)] sm:min-h-[42px] sm:w-full" icon="plus">Новая задача</UiButton>
			</div>

			<TasksTable :tasks="primaryTasks" labelledby="my-tasks" />

			<div class="mt-6 mb-3.5 flex items-center gap-3 text-body lg:mt-8 lg:mb-4 sm:justify-between">
				<h2 class="text-xl leading-7 font-semibold xs:text-lg xs:leading-6" id="secondary-tasks">Второстепенные задачи</h2>
				<UiBadge class="min-h-6 px-2 py-0.5 text-sm text-secondary">{{ secondaryTasks.length }}</UiBadge>
			</div>

			<TasksTable :tasks="secondaryTasks" labelledby="secondary-tasks" secondary />
		</main>
	</div>
</template>

<script setup lang="ts">

import { primaryTasks, secondaryTasks } from '~/data/tasks'

useHead({ title: 'Мои задачи' })

</script>
