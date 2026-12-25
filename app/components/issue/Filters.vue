<template>
	<div class="issue-filters">
		<UiSelect
			v-for="(label, k) in labels"
			:key="k"
			:label
			:options="options[k]"
			:model-value="filters[k]"
			:class="{ active: filters[k] }"
			clearable
			@update:model-value="(v) => (filters = { ...filters, [k]: v })"
		/>
	</div>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'
import type { FilterKey } from '~/types/issue'

defineProps<{ options: Record<FilterKey, Option[]> }>()

const filters = defineModel<Record<FilterKey, string | null>>({ required: true })

const labels = { project: 'Проект', author: 'Автор', activity: 'Деятельность' }

</script>
