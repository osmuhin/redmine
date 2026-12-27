<template>
	<UiBadge :class="colors[status]">
		<span class="size-1.5 rounded-full bg-current" aria-hidden="true" />
		{{ statuses[status] }}
	</UiBadge>
</template>

<script setup lang="ts">

import { statuses, type Status } from '~/types/issue'

defineProps<{ status: Status }>()

const colors = {
	New: 'text-secondary',
	InProgress: 'text-success',
	InReview: 'text-accent',
	Resolved: 'text-info'
}

</script>
