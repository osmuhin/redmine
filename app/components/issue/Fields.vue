<template>
	<div class="issue-fields">
		<IssueStatusSelect
			:model-value="issue.status"
			@update:model-value="(status) => (issue = { ...issue, status })"
		/>

		<IssueAssigneeSelect v-model="assignee" data-testid="assignee" :people />

		<UiInput
			type="number"
			min="0"
			max="100"
			label="Готовность, %"
			:model-value="String(issue.progress)"
			@update:model-value="(v) => (issue = { ...issue, progress: Math.min(100, Math.max(0, Number(v))) })"
		/>

		<UiInput
			label="Родительская задача"
			placeholder="Номер или тема"
			:model-value="issue.parent"
			@update:model-value="(parent) => (issue = { ...issue, parent })"
		/>
	</div>
</template>

<script setup lang="ts">

import type { Issue } from '~/types/issue'
import type { Option } from '~/types/ui'

const props = defineProps<{ people: Option[] }>()
const issue = defineModel<Issue>({ required: true })

const assignee = computed({
	get: () => issue.value.assignee?.id ?? null,
	set: (id: string | null) =>
		(issue.value = { ...issue.value, assignee: props.people.find((p) => p.id === id) ?? null })
})

</script>
