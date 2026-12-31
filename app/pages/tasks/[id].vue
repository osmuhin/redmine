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

			<TasksSummary :issue>
				<template v-if="issue && userId && issue.statusId" #status>
					<TasksStatusSelect :issue :saving="savingStatus" :items="options?.statuses" :loading="loadingOptions" @toggle="retryOptions" @change="changeStatus" />
				</template>

				<template v-if="issue && userId" #assignee>
					<TasksAssigneeSelect :issue :user-id="userId" :saving="savingAssignee" :items="options?.assignees" :loading="loadingOptions" @toggle="retryOptions" @change="changeAssignee" />
				</template>
			</TasksSummary>

			<TasksProject v-if="demo || issue?.projectDescription" :key="userId" :project="task.project" :user-id="userId">
				<TasksTextile v-if="issue" :text="issue.projectDescription" />

				<template v-else>
					<div class="mb-5 flex flex-wrap gap-x-6 text-[15px] font-medium text-link sm:gap-x-4 sm:gap-y-1 sm:text-sm sm:leading-[22px]">
						<UiClickable class="hover:underline" v-for="link in projectLinks" :key="link">{{ link }}</UiClickable>
					</div>

					<TasksTextile class="mb-5" :text="demoProjectResources" />

					<div class="text-body/85">
						<p>Портал объединяет сервисы для сотрудников и руководителей.</p>

						<ol class="mb-5 list-inside list-decimal">
							<li>Сотрудник создаёт заявку, прикладывает документы и следит за её статусом.</li>
							<li>Руководитель согласует заявки своего отдела и может назначать заместителя на время отпуска.</li>
						</ol>

						<p>Портал работает на 1С-Битрикс 25.0. Доступы к рабочему сайту и тестовой площадке хранятся в Sugar. После проверки изменения выкладывают в /var/www/portal/current.</p>
						<p>Для входа используется SSO. Данные сотрудников поступают из 1С, заявки передаются в Redmine. Подключены Битрикс24, чат UIS, СБИС и уведомления по почте.</p>
					</div>
				</template>
			</TasksProject>

			<TasksDetails :issue />
			<TasksHistory :issue />
		</main>
	</div>
</template>

<script setup lang="ts">

import { useToastManager } from 'reka-ui'
import type { IssueDetails, IssueOptions } from '#shared/types/issue'
import { parsePositiveId } from '#shared/utils/id'
import { demoProjectResources, task1842 } from '~/data/tasks'

definePageMeta({
	/** Использует путь как ключ страницы, чтобы при переходе к другой задаче создать карточку заново. */
	key: route => route.path,
	validate: route => parsePositiveId(route.params.id) !== undefined
})

const id = Number(useRoute().params.id)
const today = useLocalDay()
const session = useAuthSession()
const toast = useToastManager()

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

const menus = useFetch(`/api/issues/${id}/options`, {
	server: false,
	immediate: false,
	retry: 0,
	transform({ statuses, assignees }: IssueOptions) {
		const statusChanged = statuses.currentId && statuses.currentId !== issue.value?.statusId
		const assigneeChanged = assignees.items.length && assignees.currentId !== issue.value?.assigneeId

		if (statusChanged || assigneeChanged) {
			toast.add({ status: 'error', title: 'Данные задачи изменились', description: 'Обновите страницу, чтобы увидеть актуальные данные.' })
		}

		return {
			statuses: statuses.currentId && !statusChanged ? statuses.items : [],
			assignees: assigneeChanged ? [] : assignees.items
		}
	}
})

const options = menus.data

const loadingOptions = computed(() => menus.status.value === 'pending')

const { run: saveStatus, pending: savingStatus } = useTaskAction('Статус не подтверждён', menus.clear)
const { run: saveAssignee, pending: savingAssignee } = useTaskAction('Назначение не подтверждено', menus.clear)

let needsOptionsRefresh = false

function refreshOptions() {
	needsOptionsRefresh = false
	menus.clear()

	if (issue.value) menus.execute()
}

watch(() => issue.value?.id, refreshOptions, { immediate: true })

// При параллельных записях ждём оба ответа, даже если один из них завершился ошибкой.
watch([savingStatus, savingAssignee], () => {
	if (needsOptionsRefresh && !savingStatus.value && !savingAssignee.value) refreshOptions()
})

watch(menus.error, cause => {
	if (cause) toast.add({ status: 'error', title: 'Не удалось загрузить статусы и исполнителей', description: normalizeTaskError(cause, 'read') })
})

function retryOptions(open: boolean) {
	if (open && !options.value && !loadingOptions.value) menus.execute()
}

function changeStatus(fields: Pick<IssueDetails, 'statusId' | 'status'>) {
	if (!issue.value) return

	return saveStatus(async () => {
		await $fetch(`/api/issues/${id}/status`, {
			method: 'POST',
			body: { userId: userId.value, statusId: fields.statusId },
			retry: 0
		})

		updateIssue(fields)
		toast.add({ status: 'success', title: 'Статус изменён', description: fields.status })
	})
}

function changeAssignee(fields: Pick<IssueDetails, 'assigneeId' | 'assignee'>) {
	if (!issue.value) return

	return saveAssignee(async () => {
		await $fetch(`/api/issues/${id}/assignee`, {
			method: 'POST',
			body: { userId: userId.value, assigneeId: fields.assigneeId },
			retry: 0
		})

		updateIssue(fields)
	})
}

function updateIssue(fields: Pick<IssueDetails, 'statusId' | 'status'> | Pick<IssueDetails, 'assigneeId' | 'assignee'>) {
	if (!issue.value) return

	request.data.value = { ...issue.value, ...fields }
	needsOptionsRefresh = true
	clearNuxtData('my-issues')
}

/** Повторяет проверку сессии, если она завершилась ошибкой. В остальных случаях заново запрашивает карточку. */
function retry() {
	if (session.error.value) {
		return session.refresh()
	}

	return request.refresh()
}

useHead(() => ({ title: issue.value || demo.value ? `Задача #${id} — ${task.value.title}` : `Задача #${id}` }))

const projectLinks = ['Проект в Canape CRM', 'Задача с оценкой #1827']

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
