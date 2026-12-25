<template>
	<div class="issue-table">
		<table>
			<thead>
				<tr>
					<th v-for="heading in ['Задача', 'Статус', 'Автор', 'Обновлено', 'Срок']" :key="heading">
						{{ heading }}
					</th>
				</tr>
			</thead>

			<tbody>
				<tr v-for="item in items" :key="item.id" :data-testid="'row-' + item.id">
					<td>
						<strong :title="item.title">#{{ item.id }} · {{ item.title }}</strong>
						<small>{{ item.project }}</small>
					</td>

					<td><IssueStatusBadge :status="item.status" /></td>
					<td>{{ item.author.label }}</td>
					<td>{{ item.updated }}</td>
					<td>{{ formatDate(item.due) }}</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>

<script setup lang="ts">

import type { Issue } from '~/types/issue'

defineProps<{ items: Issue[] }>()

</script>
