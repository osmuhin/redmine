<template>
	<section aria-label="Сведения о задаче">
		<UiTabs class="details relative -mt-2" v-model="current" label="Сведения о задаче" :items="tabs">
			<template #description>
				<template v-if="issue">
					<p class="whitespace-pre-wrap text-body">{{ issue.description || 'Нет описания.' }}</p>
				</template>

				<UiButton class="absolute top-1 right-0 text-sm text-secondary md:static md:mx-auto md:mb-3 md:flex md:text-link" v-else variant="text" icon="pencil">
					Редактировать описание
				</UiButton>

				<div class="text-body" v-if="!issue">
					<p>При авторизации через API часть запросов возвращает 401, хотя токен действителен. Ошибка воспроизводится после обновления сессии и затрагивает интеграции корпоративного портала.</p>
					<h3 class="mt-5 mb-1 font-semibold text-primary">Ожидаемое поведение</h3>
					<p>Запросы с действующим токеном проходят без повторного входа.</p>

					<UiClickable class="mt-3 flex items-center gap-1.5 text-left text-sm leading-5 font-medium text-link hover:underline">
						<Icon class="shrink-0" name="heroicons:arrow-up-right" size="16" aria-hidden="true" />
						Ссылка на сценарий воспроизведения
					</UiClickable>
				</div>

				<div class="mt-5 mb-2 flex items-center gap-3 border-t border-border pt-3 sm:gap-2" v-if="files.length">
					<h3 class="text-lg font-semibold">Файлы</h3>
					<span class="text-sm text-secondary">{{ files.length }}</span>
					<UiButton class="ml-auto text-sm xs:px-2" v-if="!issue" variant="text" icon="plus">Добавить файл</UiButton>
				</div>

				<ul class="grid grid-cols-2 gap-4 sm:grid-cols-1 sm:gap-2.5" v-if="files.length">
					<li class="flex items-center gap-3 rounded-(--ui-radius-base) bg-highlight py-3 pr-2 pl-4 inset-ring inset-ring-border xs:gap-2 xs:pl-3" v-for="file in files" :key="file.href ?? file.name">
						<Icon class="shrink-0" :class="file.color" :name="file.icon" size="22" aria-hidden="true" />

						<div class="min-w-0 text-[15px] leading-5 font-semibold wrap-anywhere">
							{{ file.name }}
							<div class="mt-1 text-[13px] leading-[18px] font-normal text-secondary">{{ file.size }} · {{ file.date }}</div>
						</div>

						<UiButton class="ml-auto shrink-0 text-base" variant="text" icon="arrow-down-tray" :href="file.href" :download="file.name" :aria-label="'Скачать ' + file.name" />
					</li>
				</ul>
			</template>

			<template #subtasks>
				<TasksRelations :items="issue?.children" />
			</template>

			<template #related>
				<TasksRelations related :items="issue?.related" />
			</template>
		</UiTabs>
	</section>
</template>

<script setup lang="ts">

import type { IssueDetails } from '#shared/types/issue'
import { taskDate } from '~/utils/taskPreview'
import { relatedTasks, subtasks } from '~/data/tasks'

const props = defineProps<{ issue?: IssueDetails }>()

const current = ref('description')

const tabs = computed(() => [
	{ value: 'description', label: 'Описание' },
	{ value: 'subtasks', label: `Подзадачи ${props.issue?.children.length ?? subtasks.length}` },
	{ value: 'related', label: `Связанные ${props.issue?.related.length ?? relatedTasks.length}` }
])

/** Выбирает единицу по размеру файла в байтах. Килобайты округляет вверх, мегабайты показывает с точностью до десятых. */
function fileSize(bytes: number) {
	if (bytes < 1024) {
		return bytes + ' Б'
	}

	if (bytes < 1024 * 1024) {
		return Math.ceil(bytes / 1024) + ' КБ'
	}

	return (bytes / (1024 * 1024)).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' МБ'
}

const files = computed(() => props.issue ? props.issue.attachments.map(file => ({
	name: file.name,
	href: '/api/issues/' + props.issue!.id + '/attachments/' + file.id,
	icon: /\.(png|jpe?g|gif|webp)$/i.test(file.name) ? 'heroicons:photo' : 'heroicons:document-text',
	color: 'text-link',
	size: fileSize(file.size),
	date: taskDate(file.date)
})) : [
	{ name: 'auth-error.log', size: '24 КБ', icon: 'heroicons:document-text', color: 'text-link' },
	{ name: 'api-response.png', size: '146 КБ', icon: 'heroicons:photo', color: 'text-info' }
].map(file => ({ ...file, href: undefined, date: '23 дек. 2026' })))

</script>

<style scoped>

/* При translate панель становится точкой отсчёта для кнопки над описанием. */
@media (width > 48rem) {
	.details :deep(.ui-tabs__panel) {
		animation: none;
	}
}

.details :deep(.ui-tabs) {
	grid-auto-columns: max-content;
	column-gap: 24px;

	& [role="tab"] {
		padding: 14px 4px;
		font-size: 16px;
		font-weight: 600;
	}

	@media (width <= 48rem) {
		grid-auto-columns: auto;
		column-gap: 0;

		& [role="tab"] {
			font-size: 14px;
		}
	}

	@media (width <= 23rem) {
		& [role="tab"] {
			font-size: 12px;
			padding-inline: 2px;
		}
	}
}

</style>
