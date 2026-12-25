<template>
	<IssueCard :issue>
		<div>
			<span>Исполнитель</span>
			{{ issue.assignee?.label }}
		</div>

		<div>
			Готовность {{ issue.progress }}%
			<UiProgressLinear :value="issue.progress" label="Готовность" />
		</div>
	</IssueCard>
</template>

<script setup lang="ts">

import type { Issue } from '~/types/issue'

defineProps<{ issue: Issue }>()

</script>
