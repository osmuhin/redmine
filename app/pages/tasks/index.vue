<template>
	<div>
		<WorkspaceHeader :demo="guest">
			<template #today>
				<WorkspaceToday v-if="userId" :key="userId" :date="today" />
			</template>
		</WorkspaceHeader>

		<main>
			<div class="mt-[26px] mb-5 flex min-h-12 items-center gap-3 sm:mb-4 sm:flex-wrap sm:gap-y-3.5">
				<h1 class="text-[32px] leading-[38px] font-bold sm:text-[28px] sm:leading-[34px]" id="my-tasks">Мои задачи</h1>
				<UiBadge class="text-[15px] text-body" v-if="!loading && !error" :class="{ 'sm:ml-auto': guest }">{{ total }}</UiBadge>
				<UiButton class="ml-auto min-w-[146px] text-[15px] [--button-bg:#e8e8e8] [--button-fg:var(--color-panel)] sm:min-h-[42px] sm:w-full" v-if="guest" icon="plus">Новая задача</UiButton>

				<UiButton class="ml-auto sm:size-11 sm:px-0" v-else-if="userId && !error" variant="secondary" icon="arrow-path" aria-label="Обновить задачи и время" :loading="loading" @click="reload">
					<span class="sm:hidden">Обновить</span>
				</UiButton>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-panel/80 p-6 text-body" v-if="error" role="alert">
				<p>{{ message }}</p>
				<UiButton v-if="error.statusCode === 401" to="/login">Войти снова</UiButton>
				<UiButton v-else variant="secondary" icon="arrow-path" @click="reload">Повторить</UiButton>
			</div>

			<div class="grid gap-3" v-else-if="loading" role="status">
				<span class="sr-only">Загрузка задач</span>
				<UiSkeleton class="h-[76px] rounded-2xl" v-for="row in 3" :key="row" />
			</div>

			<p class="rounded-[22px] bg-panel/80 p-8 text-center text-secondary" v-else-if="!total" role="status">Нет открытых задач, назначенных вам.</p>

			<template v-else>
				<TasksTable v-if="primaryTasks.length" :tasks="primaryTasks" labelledby="my-tasks" />

				<template v-if="secondaryTasks.length">
					<div class="mt-6 mb-3.5 flex items-center gap-3 text-body lg:mt-8 lg:mb-4 sm:justify-between">
						<h2 class="text-xl leading-7 font-semibold xs:text-lg xs:leading-6" id="secondary-tasks">Второстепенные задачи</h2>
						<UiBadge class="min-h-6 px-2 py-0.5 text-sm text-secondary">{{ secondaryTasks.length }}</UiBadge>
					</div>

					<TasksTable :tasks="secondaryTasks" labelledby="secondary-tasks" secondary />
				</template>
			</template>
		</main>
	</div>
</template>

<script setup lang="ts">

import { primaryTasks as demoPrimary, secondaryTasks as demoSecondary } from '~/data/tasks'
import { localDay, taskPreview } from '~/utils/taskPreview'

useHead({ title: 'Мои задачи' })

const today = ref(localDay(new Date()))
const session = useAuthSession()

const userId = computed(() => session.data.value?.user?.id)
const guest = computed(() => session.status.value === 'success' && session.data.value?.user === null)

const issues = useFetch('/api/issues', {
	key: 'my-issues',
	query: { scope: 'mine' },
	server: false,
	immediate: false,
	retry: 0
})

watch(userId, id => {
	issues.clear()

	if (id) issues.execute()
}, { immediate: true })

const error = computed(() => session.error.value ?? (userId.value ? issues.error.value : null))
const loading = computed(() => !guest.value && (!userId.value || issues.status.value !== 'success'))
const primaryTasks = computed(() => guest.value ? demoPrimary : issues.data.value?.primary.map(issue => taskPreview(issue, today.value)) ?? [])
const secondaryTasks = computed(() => guest.value ? demoSecondary : issues.data.value?.secondary.map(issue => taskPreview(issue, today.value)) ?? [])
const total = computed(() => primaryTasks.value.length + secondaryTasks.value.length)

const message = computed(() => {
	if (session.error.value) return 'Не удалось проверить вход.'
	if (error.value?.statusCode === 401) return 'Сессия истекла. Войдите в Redmine ещё раз.'
	if (error.value?.statusCode === 403) return 'Redmine запретил доступ к списку задач.'

	return 'Не удалось загрузить задачи из Redmine.'
})

function reload() {
	if (session.error.value) return session.refresh()

	return refreshNuxtData(['my-issues', 'my-time-today'])
}

let timer: ReturnType<typeof setTimeout>

function updateDay() {
	const now = new Date()

	today.value = localDay(now)
	timer = setTimeout(updateDay, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime())
}

onMounted(updateDay)
onBeforeUnmount(() => clearTimeout(timer))

</script>
