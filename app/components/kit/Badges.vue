<template>
	<article class="kit-card" data-testid="badges">
		<h2>
			Статус и приоритет
			<small>IssueStatusBadge · IssuePriorityBadge</small>
		</h2>

		<div class="kit-row"><IssueStatusBadge v-for="(_, k) in statuses" :key="k" :status="k" /></div>
		<div class="kit-row mt-4"><IssuePriorityBadge v-for="(_, k) in priorities" :key="k" :priority="k" /></div>
	</article>
</template>

<script setup lang="ts">

import { statuses, priorities } from '~/types/issue'

</script>
