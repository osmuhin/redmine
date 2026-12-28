<template>
	<div>
		<WorkspaceHeader>
			<template #mobile>
				<UiClickable class="flex min-h-11 items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-link xs:gap-1 xs:text-xs" to="/tasks">
					<Icon name="heroicons:arrow-left" size="16" aria-hidden="true" />
					Мои задачи
				</UiClickable>

				<TasksActions />
			</template>
		</WorkspaceHeader>

		<main class="issue mt-7 grid gap-5 pb-6 text-base leading-6 lg:mt-4 lg:gap-4 sm:gap-3.5 sm:text-[15px] sm:leading-[22px]">
			<nav class="flex items-center gap-3 text-sm font-medium text-secondary lg:hidden" aria-label="Путь к задаче">
				<UiClickable class="flex items-center gap-2 hover:text-link" to="/tasks">
					<Icon name="heroicons:arrow-left" size="16" aria-hidden="true" />
					Мои задачи
				</UiClickable>

				<span aria-hidden="true">/</span>
				{{ task.project }}
				<span aria-hidden="true">/</span>
				<TasksNumber :id="task.id" />
			</nav>

			<TasksSummary />

			<section aria-labelledby="project-title">
				<div class="mb-4 flex items-center gap-5 border-b border-border pb-4 sm:justify-between sm:gap-2">
					<h2 class="shrink-0 text-xl leading-7 font-semibold sm:text-lg" id="project-title">О проекте</h2>

					<UiClickable class="flex items-center gap-1.5 border-l border-border-strong pl-5 font-semibold hover:text-link sm:border-0 sm:pl-0 sm:text-right sm:text-sm sm:leading-5 sm:font-medium sm:text-link">
						{{ task.project }}
						<span class="hidden sm:flex"><Icon name="heroicons:arrow-up-right" size="15" aria-hidden="true" /></span>
					</UiClickable>
				</div>

				<div class="mb-5 flex flex-wrap gap-x-6 text-[15px] font-medium text-link sm:gap-x-4 sm:gap-y-1 sm:text-sm sm:leading-[22px]">
					<UiClickable class="hover:underline" v-for="link in projectLinks" :key="link">{{ link }}</UiClickable>
				</div>

				<div class="text-body">
					<p>Портал объединяет сервисы для сотрудников и руководителей.</p>

					<ol class="mb-5 list-inside list-decimal">
						<li>Сотрудник создаёт заявку, прикладывает документы и следит за её статусом.</li>
						<li>Руководитель согласует заявки своего отдела и может назначать заместителя на время отпуска.</li>
					</ol>

					<p>Портал работает на 1С-Битрикс 25.0. Доступы к рабочему сайту и тестовой площадке хранятся в Sugar. После проверки изменения выкладывают в /var/www/portal/current.</p>
					<p>Для входа используется SSO. Данные сотрудников поступают из 1С, заявки передаются в Redmine. Подключены Битрикс24, чат UIS, СБИС и уведомления по почте.</p>
				</div>
			</section>

			<TasksDetails />
			<TasksHistory />
		</main>
	</div>
</template>

<script setup lang="ts">

import { task1842 as task } from '~/data/tasks'

useHead({ title: `Задача #${task.id} — ${task.title}` })

const projectLinks = ['Проект в Canape CRM', 'portal.example.org', 'test.portal.example.org', 'Макет в Figma', 'Задача с оценкой #1827']

</script>

<style scoped>

.issue > section {
	min-width: 0;
	padding: 20px 28px 24px;
	border-radius: 20px;
	background: color-mix(in srgb, var(--color-panel) 80%, transparent);
	box-shadow: inset 0 0 0 1px var(--color-border);

	@media (width <= 64rem) {
		padding: 20px;
		background: color-mix(in srgb, var(--color-raised) 94%, transparent);
	}

	@media (width <= 40rem) {
		padding: 16px;
		border-radius: 16px;
	}
}

</style>
