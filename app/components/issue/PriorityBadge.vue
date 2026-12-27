<template>
	<UiBadge :class="colors[priority]">
		<Icon v-if="priority === 'Urgent'" name="heroicons:exclamation-triangle" size="15" aria-hidden="true" />

		<span class="flex items-end gap-0.5" v-else aria-hidden="true">
			<span
				class="w-[3px] rounded-[1px] bg-current"
				v-for="(height, index) in ['h-[5px]', 'h-[9px]', 'h-[13px]']"
				:key="height"
				:class="[height, { 'opacity-25': index >= levels[priority] }]"
			/>
		</span>
		{{ priorities[priority] }}
	</UiBadge>
</template>

<script setup lang="ts">

import { priorities, type Priority } from '~/types/issue'

defineProps<{ priority: Priority }>()

const colors = {
	Low: 'text-info',
	Normal: 'text-secondary',
	High: 'text-warning',
	Urgent: 'text-danger'
}

const levels = { Low: 1, Normal: 2, High: 3 }

</script>
