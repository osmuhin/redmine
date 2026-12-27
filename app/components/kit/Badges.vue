<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="badges">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Статус и приоритет
			<code class="text-xs font-normal text-muted">UiBadge</code>
		</h3>

		<div class="grid grid-cols-[7rem_1fr] items-center gap-4 sm:grid-cols-1">
			<h4 class="text-sm text-secondary">Статус</h4>

			<div class="flex flex-wrap gap-2">
				<IssueStatusBadge v-for="(_, status) in statuses" :key="status" :status />
			</div>

			<h4 class="text-sm text-secondary">Приоритет</h4>

			<div class="flex flex-wrap gap-2">
				<IssuePriorityBadge v-for="(_, priority) in priorities" :key="priority" :priority />
			</div>
		</div>
	</article>
</template>

<script setup lang="ts">

import { priorities, statuses } from '~/types/issue'

</script>
