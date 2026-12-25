<template>
	<article class="kit-card kit-wide" data-testid="issue-list">
		<h2>
			Список задач
			<small>IssueTable · IssueCard</small>
		</h2>

		<IssueTable class="md:hidden" :items />

		<div class="hidden gap-3 md:grid">
			<template v-for="issue in items" :key="issue.id">
				<IssueSubtaskCard v-if="issue.parent" :issue />
				<IssueCard v-else :issue />
			</template>
		</div>
	</article>
</template>

<script setup lang="ts">

import { createIssues } from '~/kit/issues'

const items = createIssues()

</script>
