<template>
	<UiSelect
		class="assignee w-fit max-w-full lg:order-last"
		v-if="!items || editable"
		:items="groups"
		:model-value="issue.assigneeId"
		label="Сменить исполнителя"
		search-label="Поиск по имени"
		:placeholder="issue.assignee || 'Назначена · Никому'"
		searchable
		:loading
		:disabled="saving"
		:empty-label="!items ? '' : undefined"
		:aria-busy="loading || saving"
		@update:open="emit('toggle', $event)"
		@update:model-value="change"
	>
		<template #selected="{ item }">
			<UiSpinner class="size-6 shrink-0" v-if="saving" label="Сохранение назначения" />
			<UiAvatar class="size-6 shrink-0 text-[10px]" v-else :name="issue.assignee || item.label" aria-hidden="true" />
			<span class="font-normal text-secondary">Назначена</span>
			<span class="truncate">{{ issue.assignee || item.label }}</span>
		</template>

		<template #item="{ item }">
			<UiAvatar class="size-6 shrink-0 bg-accent-soft text-[10px] text-link" :name="item.label" aria-hidden="true" />
			<span class="text-secondary" v-if="item.id === userId">Я</span>
			<span class="text-secondary" v-else-if="item.id === issue.authorId">Автор</span>
			<span class="min-w-0 text-left wrap-anywhere">{{ item.label }}</span>
		</template>
	</UiSelect>

	<span class="flex min-h-9 w-fit max-w-full items-center gap-2 px-2.5 text-[13px] font-semibold text-body lg:order-last sm:min-h-11" v-else>
		<UiAvatar class="size-6 shrink-0 bg-accent-soft text-[10px] text-link" v-if="issue.assignee" :name="issue.assignee" aria-hidden="true" />
		<span class="font-normal text-secondary">Назначена</span>
		<span class="min-w-0 wrap-anywhere">{{ issue.assignee || 'Никому' }}</span>
	</span>
</template>

<script setup lang="ts">

import type { IssueDetails, IssueOptions } from '#shared/types/issue'

const props = defineProps<{ issue: IssueDetails; userId: number; saving: boolean; items?: IssueOptions['assignees']['items']; loading: boolean }>()
const emit = defineEmits<{ change: [fields: Pick<IssueDetails, 'assigneeId' | 'assignee'>]; toggle: [open: boolean] }>()

const editable = computed(() => props.items?.some(item => item.id !== props.issue.assigneeId))

const groups = computed(() => {
	const { assigneeId: id, assignee: label } = props.issue
	const items = props.items ?? (id && label ? [{ id, label, disabled: true }] : [])
	const participants = new Set(props.issue.participantIds)
	const first = [...new Set([props.userId, props.issue.authorId])]
	const others = items.filter(item => !first.includes(item.id))

	return [
		{ items: first.flatMap(id => items.filter(item => item.id === id)) },
		{ label: 'Участвовали в задаче', items: others.filter(item => participants.has(item.id)) },
		{ label: 'Остальные сотрудники', items: others.filter(item => !participants.has(item.id)) }
	]
})

function change(assigneeId: number | null) {
	const item = props.items?.find(person => person.id === assigneeId)

	if (!item || assigneeId === props.issue.assigneeId) return

	emit('change', { assigneeId: item.id, assignee: item.label })
}

</script>

<style scoped>

.assignee :deep(.ui-field-label) {
	position: absolute;
	width: 1px;
	height: 1px;
	overflow: hidden;
	clip-path: inset(50%);
}

.assignee :deep(.ui-select__box > button) {
	min-height: 36px;
	padding-inline: 10px;
	font-size: 13px;
	font-weight: 600;

	@media (width <= 40rem) {
		min-height: 44px;
	}
}

.assignee :deep(.ui-select__panel) {
	position-area: bottom span-left;
	position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
	justify-self: end;
	width: min(292px, 100vw - 48px);
	max-height: min(452px, 100% - 14px);

	&::before {
		content: 'Сменить исполнителя';
		display: block;
		padding: 6px 10px 10px;
		font-size: 13px;
		font-weight: 600;
	}
}

</style>
