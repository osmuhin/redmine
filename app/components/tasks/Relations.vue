<template>
	<div>
		<p class="py-3 text-secondary" v-if="items && !items.length">{{ related ? 'Нет связанных задач.' : 'Нет подзадач.' }}</p>

		<table class="w-full text-left text-[15px] leading-[22px] text-body lg:block" v-else :aria-label="related ? 'Связанные задачи' : 'Подзадачи'">
			<thead class="text-sm text-secondary lg:sr-only">
				<tr>
					<th scope="col">Номер</th>
					<th scope="col">{{ related ? 'Задача' : 'Подзадача' }}</th>
					<th v-if="related" scope="col">Тип связи</th>
					<th scope="col">Статус</th>
					<th scope="col">{{ personLabel }}</th>
					<th scope="col">Срок</th>
					<th v-if="!related" scope="col">Готовность</th>
				</tr>
			</thead>

			<tbody class="lg:grid lg:grid-cols-2 lg:gap-3 md:grid-cols-1">
				<tr class="border-t border-border lg:grid lg:grid-cols-2 lg:items-center lg:gap-y-3 lg:rounded-(--ui-radius-lg) lg:border-0 lg:bg-highlight lg:p-4 xs:p-3" v-for="(task, index) in rows" :key="task.id + '-' + index">
					<td class="font-medium text-secondary">#{{ task.id }}</td>

					<th class="text-base leading-[22px] font-semibold text-pretty text-primary lg:col-span-full" scope="row">
						<NuxtLink class="hover:text-link" v-if="items" :to="'/tasks/' + task.id">{{ task.title }}</NuxtLink>
						<template v-else>{{ task.title }}</template>
					</th>

					<td class="text-link lg:col-span-full" v-if="related">{{ task.relation }}</td>

					<td class="lg:col-start-2 lg:row-start-1 lg:justify-self-end">
						<TasksStatus :status="task.status" />
					</td>

					<td class="meta lg:pr-2">
						<span class="hidden text-[13px] text-secondary lg:block" aria-hidden="true">{{ personLabel }}</span>
						{{ task.person }}
					</td>

					<td class="meta">
						<span class="hidden text-[13px] text-secondary lg:block" aria-hidden="true">Срок</span>
						{{ task.due }}
					</td>

					<td class="lg:col-span-full lg:row-start-3" v-if="!related">
						<div class="flex items-center gap-3" v-if="task.progress !== null">
							<span class="hidden text-sm text-secondary lg:block" aria-hidden="true">Готовность</span>
							<UiProgress class="min-w-16 flex-1" :value="task.progress" :label="'Готовность задачи #' + task.id" />
							<span class="w-9 text-right text-sm tabular-nums">{{ task.progress }}%</span>
						</div>

						<span v-else>—</span>
					</td>
				</tr>
			</tbody>
		</table>

		<UiButton class="mt-4 text-sm sm:w-full" v-if="!items" variant="accent" icon="plus">{{ related ? 'Добавить связь' : 'Добавить подзадачу' }}</UiButton>
	</div>
</template>

<script setup lang="ts">

import type { IssueLink } from '#shared/types/issue'
import { taskDate } from '~/utils/taskPreview'
import { relatedTasks, subtasks } from '~/data/tasks'

const props = defineProps<{ related?: boolean; items?: IssueLink[] }>()

const rows = computed(() => {
	if (props.items) {
		return props.items.map(item => ({ ...item, due: taskDate(item.dueDate) }))
	}

	if (props.related) {
		return relatedTasks.map(task => ({ ...task, person: task.author, progress: null }))
	}

	return subtasks.map(task => ({ ...task, person: task.assignee, relation: undefined }))
})

const personLabel = computed(() => props.related ? 'Автор' : 'Назначена')

</script>

<style scoped>

thead th {
	font-weight: 500;
}

@media (width > 64rem) {
	th,
	td {
		padding: 14px 16px 14px 0;

		&:last-child {
			padding-right: 0;
		}
	}

	thead th {
		padding-top: 4px;
	}
}

@media (width <= 64rem) {
	.meta {
		align-self: stretch;
		padding-top: 8px;
		border-top: 1px solid var(--color-border);
		font-size: 14px;
	}
}

</style>
