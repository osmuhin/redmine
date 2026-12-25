<template>
	<span class="issue-priority" :data-priority="priority">
		<i v-for="i in 3" :key="i" :class="{ dim: i > count[priority] }" />
		{{ priorities[priority] }}
	</span>
</template>

<script setup lang="ts">

import { priorities, type Priority } from '~/types/issue'

defineProps<{ priority: Priority }>()

const count = { Low: 1, Normal: 2, High: 3, Urgent: 3 }

</script>
