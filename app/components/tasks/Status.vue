<template>
	<UiBadge class="text-xs leading-4 saturate-65" :class="statusColors[status]">{{ status }}</UiBadge>
</template>

<script setup lang="ts">

import type { TaskPreview } from '~/data/tasks'

defineProps<{ status: TaskPreview['status'] }>()

const statusColors = {
	'В работе': 'bg-emerald-500/15 text-success',
	'Новая': 'bg-sky-500/15 text-info',
	'На проверке': 'bg-violet-500/18 text-accent',
	'Отложена': 'bg-amber-500/15 text-warning'
}

</script>
