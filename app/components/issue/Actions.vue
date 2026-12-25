<template>
	<div class="issue-actions">
		<IssueStatusSelect :model-value="issue.status" @update:model-value="issue = { ...issue, status: $event }" />
		<IssueAssigneeSelect :people :model-value="issue.assignee?.id ?? null" @update:model-value="assign" />
		<UiButton icon="chat-bubble-left" @click="$emit('action', 'comment')">Добавить комментарий</UiButton>
		<UiButton icon="clock" variant="accent" @click="$emit('action', 'log')">Записать время</UiButton>

		<UiButton
			icon="pencil-square"
			variant="secondary"
			aria-label="Редактировать"
			@click="$emit('action', 'edit')"
		/>

		<UiButton icon="ellipsis-horizontal" variant="secondary" aria-label="Ещё" @click="$emit('action', 'more')" />
	</div>
</template>

<script setup lang="ts">

import type { Issue } from '~/types/issue'
import type { Option } from '~/types/ui'

const props = defineProps<{ people: Option[] }>()
const issue = defineModel<Issue>({ required: true })

defineEmits<{ action: ['edit' | 'more' | 'log' | 'comment'] }>()

function assign(id: string | null) {
	issue.value = { ...issue.value, assignee: props.people.find((p) => p.id === id) ?? null }
}

</script>
