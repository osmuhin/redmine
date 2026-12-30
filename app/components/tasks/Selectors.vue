<template>
	<div class="selectors flex items-center gap-3 sm:grid sm:grid-cols-[2fr_3fr] sm:gap-2">
		<UiSelect class="status" v-model="status" label="Статус" :items="statuses" :class="statuses.find(item => item.id === status)?.color">
			<template #selected="{ item }">
				<span class="size-1.5 shrink-0 rounded-full bg-current sm:hidden" />
				{{ item.label }}
			</template>

			<template #item="{ item }">
				<span class="size-2 rounded-full bg-current" :class="item.color" />
				{{ item.label }}
			</template>
		</UiSelect>

		<UiSelect class="assignee min-w-44 sm:min-w-0" v-model="assignee" label="Назначена" :items="assignees" search-label="Поиск по имени" searchable>
			<template #selected="{ item }">
				<UiAvatar class="size-6 text-[10px] sm:hidden" :name="item.label" aria-hidden="true" />
				<span class="mx-1 font-normal text-secondary xl:hidden">Назначена</span>
				{{ item.label }}
			</template>

			<template #item="{ item }">
				<UiAvatar class="size-6 bg-accent-soft text-[10px] text-link" :name="item.label" aria-hidden="true" />
				<span class="text-secondary" v-if="item.label === task.author">Автор</span>
				{{ item.label }}
			</template>
		</UiSelect>
	</div>
</template>

<script setup lang="ts">

import { task1842 as task } from '~/data/tasks'

const status = ref<string | null>(task.status)
const assignee = ref<string | null>('Мария Соколова')

const statuses = [
	{ id: 'Новая', label: 'Новая', color: 'text-secondary' },
	{ id: 'В работе', label: 'В работе', color: 'text-success' },
	{ id: 'На проверке', label: 'На проверке', color: 'text-accent' },
	{ id: 'Решена', label: 'Решена', color: 'text-success' }
]

const people = (names: string[]) => names.map(label => ({ id: label, label }))

const assignees = [
	{ items: people(['Я', task.author]) },
	{ label: 'Участвовали в задаче', items: people(['Мария Соколова', 'Иван Петров']) },
	{ label: 'Остальные сотрудники', items: people(['Анна Белова', 'Дмитрий Орлов', 'Елена Смирнова']) }
]

</script>

<style scoped>

.selectors :deep(.ui-field-label) {
	color: var(--color-secondary);

	@media (width > 64rem) {
		display: none;
	}
}

.selectors :deep(.ui-select__box > button) {
	min-height: 36px;
	padding-inline: 10px;
	font-weight: 600;

	@media (width <= 64rem) {
		min-height: 40px;
	}

	@media (width <= 40rem) {
		gap: 4px;
		padding-inline: 6px;
		font-size: 13px;
		line-height: 16px;
	}
}

.status :deep(.ui-select__box) {
	background: color-mix(in srgb, currentColor 14%, var(--color-panel));

	& > button {
		font-size: 13px;
	}
}

.assignee :deep(.ui-select__box) {
	background: var(--color-control);
}

.status :deep(.ui-select__panel) {
	position-area: bottom span-right;
	justify-self: start;
	width: 192px;
}

.assignee :deep(.ui-select__panel) {
	position-area: bottom span-left;
	justify-self: end;
	width: min(292px, 100vw - 48px);
	max-height: min(452px, 100% - 14px);
}

</style>
