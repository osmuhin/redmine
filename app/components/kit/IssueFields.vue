<template>
	<article class="kit-card kit-wide" data-testid="issue-fields">
		<h2>
			Поля задачи
			<small>IssueFields</small>
		</h2>

		<IssueFields v-model="issue" :people />
	</article>
</template>

<script setup lang="ts">

import { createIssues, people } from '~/kit/issues'

const issue = ref(createIssues()[0]!)

</script>
