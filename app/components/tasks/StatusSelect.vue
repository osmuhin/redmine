<template>
	<UiSelect
		class="issue-status max-w-full"
		v-if="!items || items.length > 1"
		:class="taskStatusColor(issue.status)"
		:items="[{ label: 'Изменить статус', items: options }]"
		:model-value="issue.statusId"
		label="Изменить статус"
		:loading
		:disabled="saving"
		:aria-busy="loading || saving"
		@update:open="emit('toggle', $event)"
		@update:model-value="change"
	>
		<template #selected>
			<span class="grid size-3.5 shrink-0 place-items-center">
				<UiSpinner class="size-3.5" v-if="saving" label="Сохранение статуса" />
				<span class="size-2 rounded-full bg-current" v-else />
			</span>

			<span class="truncate">{{ issue.status }}</span>
		</template>

		<template #item="{ item }">
			<span class="size-2 shrink-0 rounded-full bg-current" :class="taskStatusColor(item.label)" />
			{{ item.label }}
		</template>
	</UiSelect>

	<TasksStatus v-else :status="issue.status" />
</template>

<script setup lang="ts">

import type { IssueDetails, IssueOptions } from '#shared/types/issue'

const props = defineProps<{ issue: IssueDetails; saving: boolean; items?: IssueOptions['statuses']['items']; loading: boolean }>()
const emit = defineEmits<{ change: [fields: Pick<IssueDetails, 'statusId' | 'status'>]; toggle: [open: boolean] }>()

// Для закрытого селекта достаточно текущего статуса из карточки.
const options = computed(() => props.items ?? (props.issue.statusId
	? [{ id: props.issue.statusId, label: props.issue.status, disabled: true }]
	: []))

function change(statusId: number | null) {
	const item = props.items?.find(status => status.id === statusId)

	if (!item || statusId === props.issue.statusId) return

	emit('change', { statusId: item.id, status: item.label })
}

</script>

<style scoped>

.issue-status :deep(.ui-field-label) {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
}

.issue-status :deep(.ui-select__box) {
	opacity: 1;

	& > button {
		min-height: 36px;
		padding-inline: 10px;
		font-size: 13px;
		font-weight: 600;

		&:disabled {
			cursor: progress;
		}

		@media (width <= 40rem) {
			min-height: 44px;
		}
	}
}

.issue-status :deep(.ui-select__panel) {
	position-area: bottom span-right;
	justify-self: start;
	width: min(260px, 100vw - 48px);
	max-height: min(420px, 100% - 14px);
}

</style>
