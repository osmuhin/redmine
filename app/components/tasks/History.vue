<template>
	<section aria-labelledby="history-title">
		<div class="flex flex-wrap items-center gap-4 border-b border-border pb-4 sm:gap-3 xs:gap-x-1">
			<div>
				<h2 class="text-xl leading-7 font-semibold sm:text-lg" id="history-title">История</h2>
				<p class="mt-1 text-sm leading-5 text-secondary md:hidden">Изменения и комментарии</p>
			</div>

			<UiSwitch class="ml-auto min-h-10 flex-row-reverse gap-3 px-3 text-sm sm:w-full sm:justify-between sm:text-[13px] xs:gap-1.5 xs:px-1.5 xs:text-xs" :model-value="hideChanges" @update:model-value="change({ hideChanges: $event })">
				Скрыть изменения
			</UiSwitch>

			<div class="">
				<UiDropdown :items="sortOptions" align="end" @select="change({ sortOrder: $event.id })">
					<UiButton class="text-sm" variant="secondary">
						<span class="sr-only">Сортировка истории.</span>
						{{ sortOrder.label }}
						<Icon name="heroicons:chevron-down" size="16" aria-hidden="true" />
					</UiButton>
				</UiDropdown>
			</div>

			<UiButton class="text-sm sm:min-h-11 sm:w-full" v-if="!issue" variant="secondary" icon="plus">Добавить комментарий</UiButton>
		</div>

		<div class="grid">
			<UiHeightAnimation class="col-start-1 row-start-1">
				<UiReveal>
					<p class="pt-4 text-secondary" v-if="empty">Нет комментариев.</p>
				</UiReveal>
			</UiHeightAnimation>

			<ol class="col-start-1 row-start-1 min-w-0" :aria-hidden="empty">
				<li v-for="entry in history" :key="entry.id" :inert="entry.hidden">
					<UiHeightAnimation>
						<UiReveal>
							<div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-5 sm:gap-y-3 sm:py-4" v-if="!entry.hidden">
								<UiAvatar class="row-span-2 size-9 self-start sm:row-span-1" :class="!issue && entry.author === 'Мария Соколова' ? 'bg-accent/25 text-link' : 'bg-info/20 text-info'" :name="entry.author" aria-hidden="true" />

								<div class="flex flex-wrap items-center gap-3 sm:block">
									<strong class="font-semibold">{{ entry.author }}</strong>
									<UiBadge class="text-xs text-warning sm:ml-2" v-if="entry.private">Приватный комментарий</UiBadge>
									<span class="text-secondary sm:hidden" aria-hidden="true">·</span>
									<span class="text-[13px] leading-5 text-secondary sm:block"><RelativeTime :value="entry.date" /></span>
								</div>

								<div class="text-body sm:col-span-full">
									<TasksTextile v-if="entry.message" :text="entry.message" />

									<UiReveal v-if="entry.changes.length">
										<div v-if="!hideChanges">
											<div class="change-row mt-3 grid items-center gap-3 rounded-(--ui-radius-base) bg-highlight px-4 py-3 text-sm leading-5 font-semibold inset-ring inset-ring-border sm:gap-2 xs:px-2" v-for="(change, index) in entry.changes" :key="index">
												<span class="font-normal text-secondary">{{ change.label }}</span>

												<div class="flex min-w-0 flex-wrap items-center gap-2 sm:gap-1">
													<TasksHistoryValue :field="change.field" :value="change.from" />
													<Icon class="shrink-0" name="heroicons:arrow-right" size="16" aria-hidden="true" />
													<TasksHistoryValue :field="change.field" :value="change.to" />
												</div>
											</div>
										</div>
									</UiReveal>
								</div>
							</div>
						</UiReveal>
					</UiHeightAnimation>
				</li>
			</ol>
		</div>

		<div class="flex justify-end border-t border-border pt-5 sm:pt-4" v-if="!issue">
			<UiButton class="text-sm sm:min-h-11 sm:w-full" variant="secondary" icon="plus">Добавить комментарий</UiButton>
		</div>
	</section>
</template>

<script setup lang="ts">

import type { IssueDetails } from '#shared/types/issue'
import { taskHistory } from '~/utils/taskHistory'

const props = defineProps<{ issue?: IssueDetails }>()

const { settings, change } = useHistorySettings()

const hideChanges = computed(() => settings.value.hideChanges)

const sortOptions = [
	{ id: 'newest', label: 'Сначала новые' },
	{ id: 'oldest', label: 'Сначала старые' }
] as const

const sortOrder = computed(() => settings.value.sortOrder === 'newest' ? sortOptions[0] : sortOptions[1])

const demoHistory = [
	{
		author: 'Мария Соколова',
		date: '2026-12-23T10:24',
		message: 'Проверила воспроизведение: токен сбрасывается после обновления сессии. Добавила лог ответа API.',
		change: { from: 'Новая', to: 'В работе' }
	},
	{ author: 'Александр Иванов', date: '2026-12-22T18:12', message: 'Добавил описание сценария и приложил файлы для диагностики.' },
	{ author: 'Иван Петров', date: '2026-12-22T17:48', message: 'Проверил шлюз API. После обновления сессии запрос уходит со старым токеном. Изучаю обновление токена в middleware.' },
	{ author: 'Мария Соколова', date: '2026-12-22T15:10', message: 'Сценарий повторяется в production и staging. Шаги воспроизведения добавила в описание.' },
	{ author: 'Иван Петров', date: '2026-12-21T16:20', message: 'Нужен лог ответа 401 и время истечения токена. Без них не локализовать сбой.' },
	{ author: 'Александр Иванов', date: '2026-12-21T11:05', message: 'В интеграции с порталом появились отказы авторизации после 15–20 минут работы.' }
]

const entries = computed(() => {
	const issue = props.issue

	if (!issue) {
		return demoHistory.map((item, id) => ({
			...item, id, hidden: false, private: false, changes: item.change ? [{ field: 'status_id' as const, label: 'Статус', ...item.change }] : []
		}))
	}

	return taskHistory(issue, hideChanges.value)
})

const empty = computed(() => entries.value.every(entry => entry.hidden))
const history = computed(() => sortOrder.value.id === 'newest' ? entries.value : [...entries.value].reverse())

</script>

<style scoped>

.change-row {
	grid-template-columns: clamp(7rem, 16%, 11rem) minmax(0, 1fr);
	overflow-wrap: anywhere;

	@media (width <= 40rem) {
		grid-template-columns: min(30%, 7rem) minmax(0, 1fr);
	}
}

li:not([inert]) ~ li:not([inert]) {
	background: linear-gradient(var(--color-border) 0 0) top right / calc(100% - 48px) 1px no-repeat;

	@media (width <= 40rem) {
		background-size: 100% 1px;
	}
}

</style>
