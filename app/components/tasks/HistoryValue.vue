<template>
	<span v-if="value === '—'">—</span>
	<TasksStatus v-else-if="field === 'status_id'" :status="value" />

	<span class="inline-flex max-w-full items-center gap-1.5" v-else-if="field === 'assigned_to_id'">
		<UiAvatar class="size-6 bg-info/20 text-[10px] text-info" v-if="!/^#\d+$/.test(value)" :name="value" aria-hidden="true" />
		<Icon class="shrink-0 text-secondary" v-else name="heroicons:user-circle" size="24" aria-hidden="true" />
		<span class="min-w-0">{{ value }}</span>
	</span>

	<span class="tabular-nums" v-else-if="field === 'estimated_hours' && Number.isFinite(Number(value))">{{ formatDuration(Math.round(Number(value) * 60)) }}</span>
	<span class="min-w-0 whitespace-pre-wrap" v-else>{{ value }}</span>
</template>

<script setup lang="ts">

import type { IssueJournal } from '#shared/types/issue'
import { formatDuration } from '~/utils/formatDuration'

defineProps<{ field?: IssueJournal['changes'][number]['field']; value: string }>()

</script>
