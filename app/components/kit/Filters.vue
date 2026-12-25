<template>
	<article class="kit-card kit-wide" data-testid="filters">
		<h2>
			Фильтры
			<small>IssueFilters</small>
		</h2>

		<IssueFilters
			v-model="filters"
			:options="{
				author: people,
				project: [
					{ id: '1', label: 'Портал' },
					{ id: '2', label: 'Сайт' }
				],
				activity: [
					{ id: '1', label: 'Разработка' },
					{ id: '2', label: 'Дизайн' }
				]
			}"
		/>
	</article>
</template>

<script setup lang="ts">

import { people } from '~/kit/issues'
import type { FilterKey } from '~/types/issue'

const filters = ref<Record<FilterKey, string | null>>({ project: '1', author: null, activity: null })

</script>
