<template>
	<div class="time-entry">
		<span>{{ issue.project }} · {{ formatDate(entry.date) }}</span>
		<b>{{ timeLabel(entry.minutes) }}</b>
		<strong>#{{ entry.issueId }} {{ issue.title }}</strong>
		<span>{{ entry.activity }} {{ entry.comment }}</span>
	</div>
</template>

<script setup lang="ts">

import type { Entry } from '~/types/time'
import type { Issue } from '~/types/issue'

defineProps<{ entry: Entry; issue: Pick<Issue, 'title' | 'project'> }>()

</script>
