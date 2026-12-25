<template>
	<div class="issue-card" :data-testid="'card-' + issue.id">
		<header>
			#{{ issue.id }}
			<IssueStatusBadge :status="issue.status" />
		</header>

		<strong>{{ issue.title }}</strong>
		<p>{{ issue.project }}</p>

		<div>
			<span>Автор</span>
			{{ issue.author.label }}
		</div>

		<div>
			<span>Срок завершения</span>
			{{ formatDate(issue.due) }}
		</div>

		<div>
			<span>Обновлено</span>
			{{ issue.updated }}
		</div>

		<slot />
	</div>
</template>

<script setup lang="ts">

import type { Issue } from '~/types/issue'

defineProps<{ issue: Issue }>()

</script>
