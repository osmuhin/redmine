<template>
	<div>
		<WorkspaceHeader :demo>
			<template #today>
				<WorkspaceToday v-if="userId" :key="userId" :date="today" />
			</template>

			<template #mobile>
				<UiClickable class="flex min-h-11 items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-link xs:gap-1 xs:text-xs" to="/tasks">
					<Icon name="heroicons:arrow-left" size="16" aria-hidden="true" />
					Мои задачи
				</UiClickable>

				<TasksActions v-if="demo" />
			</template>
		</WorkspaceHeader>

		<div class="mt-7 flex flex-wrap items-center gap-4 rounded-[22px] bg-panel/80 p-6 text-body" v-if="error || needsLogin" role="alert">
			<p class="w-full">{{ message }}</p>
			<UiButton v-if="needsLogin" :to="'/login?issue=' + id">Войти</UiButton>
			<UiButton v-else-if="error?.statusCode !== 403 && error?.statusCode !== 404" @click="retry">Повторить</UiButton>
			<UiButton to="/tasks" variant="secondary" icon="arrow-left">Мои задачи</UiButton>
		</div>

		<div class="mt-7 grid gap-5" v-else-if="!demo && !issue" role="status">
			<span class="sr-only">Загрузка задачи</span>
			<UiSkeleton class="h-8 w-64" />
			<UiSkeleton class="h-72 rounded-[20px]" />
			<UiSkeleton class="h-48 rounded-[20px]" />
		</div>

		<main class="issue mt-7 grid gap-5 pb-6 text-base leading-6 lg:mt-4 lg:gap-4 sm:gap-3.5 sm:text-[15px] sm:leading-[22px]" v-else>
			<nav class="flex min-w-0 flex-wrap items-center gap-3 text-sm font-medium wrap-anywhere text-secondary lg:hidden" aria-label="Путь к задаче">
				<UiClickable class="flex items-center gap-2 hover:text-link" to="/tasks">
					<Icon name="heroicons:arrow-left" size="16" aria-hidden="true" />
					Мои задачи
				</UiClickable>

				<span aria-hidden="true">/</span>
				{{ task.project }}
				<span aria-hidden="true">/</span>
				<TasksNumber :id="task.id" />
			</nav>

			<TasksSummary :issue />

			<section v-if="demo" aria-labelledby="project-title">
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

			<section v-else-if="issue?.projectDescription" aria-labelledby="project-title">
				<h2 class="mb-4 border-b border-border pb-4 text-xl leading-7 font-semibold sm:text-lg" id="project-title">О проекте · {{ issue.project }}</h2>
				<p class="whitespace-pre-wrap text-body">{{ issue.projectDescription }}</p>
			</section>

			<TasksDetails :issue />
			<TasksHistory :issue />
		</main>
	</div>
</template>

<script setup lang="ts">

import { task1842 } from '~/data/tasks'

definePageMeta({
	/** Использует путь как ключ страницы, чтобы при переходе к другой задаче создать карточку заново. */
	key: route => route.path,
	/** Допускает в маршруте только положительный целочисленный ID без ведущих нулей и потери точности. */
	validate: route => /^[1-9]\d*$/.test(String(route.params.id)) && Number.isSafeInteger(Number(route.params.id))
})

const id = Number(useRoute().params.id)
const today = useLocalDay()
const session = useAuthSession()

const userId = computed(() => session.data.value?.user?.id)
const guest = computed(() => session.status.value === 'success' && session.data.value?.user === null)
const demo = computed(() => guest.value && id === task1842.id)

const request = useFetch(`/api/issues/${id}`, { server: false, immediate: false, retry: 0 })

watch(userId, user => {
	request.clear()

	if (user) {
		request.execute()
	}
}, { immediate: true })

const issue = computed(() => userId.value && request.status.value === 'success' ? request.data.value ?? undefined : undefined)
const task = computed(() => issue.value ?? task1842)
const error = computed(() => session.error.value ?? request.error.value)
const needsLogin = computed(() => (guest.value && !demo.value) || error.value?.statusCode === 401)

const message = computed(() => {
	if (needsLogin.value) {
		return 'Войдите в Redmine, чтобы открыть задачу.'
	}

	if (error.value?.statusCode === 403) {
		return 'Нет доступа к этой задаче.'
	}

	if (error.value?.statusCode === 404) {
		return 'Задача не найдена или недоступна.'
	}

	return 'Не удалось загрузить задачу из Redmine.'
})

/** Повторяет проверку сессии, если она завершилась ошибкой. В остальных случаях заново запрашивает карточку. */
function retry() {
	if (session.error.value) {
		return session.refresh()
	}

	return request.refresh()
}

useHead(() => ({ title: issue.value || demo.value ? `Задача #${id} — ${task.value.title}` : `Задача #${id}` }))

const projectLinks = ['Проект в Canape CRM', 'portal.example.org', 'test.portal.example.org', 'Макет в Figma', 'Задача с оценкой #1827']

</script>

<style scoped>

.issue > section {
	min-width: 0;
	overflow-wrap: anywhere;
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
