<template>
	<div class="task-list" :class="{ 'is-secondary': secondary }">
		<table class="w-full table-fixed border-separate text-left text-sm leading-5 text-body lg:block" :aria-labelledby="labelledby">
			<colgroup class="lg:hidden">
				<col class="w-[72px]" />
				<col />
			</colgroup>

			<colgroup class="lg:hidden">
				<col class="w-[13.7%] xl:w-[140px]" />
				<col class="w-[18.1%] xl:w-[180px]" />
				<col class="w-[13.3%] xl:w-[132px]" />
				<col class="w-[14.1%] xl:w-[156px]" />
			</colgroup>

			<thead class="text-secondary lg:sr-only">
				<tr>
					<th colspan="2" scope="colgroup">Задача</th>
					<th scope="col">Статус</th>
					<th scope="col">Автор</th>
					<th class="lg:hidden" scope="col">Обновлена</th>
					<th scope="col">Срок завершения</th>
				</tr>
			</thead>

			<tbody class="lg:grid lg:grid-cols-2 lg:gap-2.5 sm:grid-cols-1">
				<tr v-for="task in tasks" :key="task.id">
					<td class="task-id font-medium text-secondary">#{{ task.id }}</td>

					<th class="subject text-[17px] leading-[23px] font-semibold text-pretty text-primary" scope="row">
						{{ task.title }}
						<span class="mt-1 block text-sm leading-5 font-normal text-secondary">{{ task.project }} · {{ task.type }}</span>
					</th>

					<td class="lg:col-start-2 lg:row-start-1 lg:justify-self-end">
						<UiBadge class="text-xs leading-4 saturate-65" :class="statusColors[task.status]">{{ task.status }}</UiBadge>
					</td>

					<td class="meta lg:pr-2">
						<span class="meta-label hidden lg:block" aria-hidden="true">Автор</span>
						{{ task.author }}
					</td>

					<td class="text-secondary lg:hidden">{{ task.updated }}</td>

					<td class="meta font-medium lg:pl-3">
						<span class="meta-label hidden lg:block" aria-hidden="true">Срок завершения</span>

						<span v-if="task.due" :class="{ 'lg:text-danger': task.overdue }">
							<template v-if="task.overdue">
								<span class="mr-1 hidden align-text-bottom lg:inline-flex" aria-hidden="true">
									<Icon name="heroicons:exclamation-circle" size="16" />
								</span>

								<span class="sr-only">Просрочена, </span>
							</template>
							{{ task.due }}
						</span>

						<template v-else>
							<span class="lg:hidden">—</span>
							<span class="hidden lg:inline">Не указан</span>
						</template>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>

<script setup lang="ts">

import type { TaskPreview } from '~/data/tasks'

defineProps<{ tasks: TaskPreview[]; labelledby: string; secondary?: boolean }>()

const statusColors = {
	'В работе': 'bg-emerald-500/15 text-success',
	'Новая': 'bg-sky-500/15 text-info',
	'На проверке': 'bg-violet-500/18 text-accent',
	'Отложена': 'bg-amber-500/15 text-warning'
}

</script>

<style scoped>

thead th {
	font-weight: 500;
}

@media (width > 64rem) {
	.task-list {
		padding: 12px;
		border-radius: 24px;
		background: rgb(19 19 20 / 76%);
		box-shadow: inset 0 0 0 1px var(--color-border-strong);
	}

	table {
		border-spacing: 0 3px;
	}

	th,
	td {
		padding-inline: 14px 0;
		overflow-wrap: anywhere;

		&:first-child {
			border-radius: var(--ui-radius-sm) 0 0 var(--ui-radius-sm);
		}

		&:last-child {
			border-radius: 0 var(--ui-radius-sm) var(--ui-radius-sm) 0;
		}
	}

	thead th {
		height: 46px;
		background: var(--color-highlight);
	}

	tbody::before {
		content: "";
		display: table-row;
		height: 2px;
	}

	tbody :is(td, th) {
		height: 76px;
		background: rgb(255 255 255 / 2.5%);
	}

	.task-id,
	.subject {
		vertical-align: baseline;
	}

	.subject {
		padding-block: 14px;
	}

	.meta {
		font-size: 15px;
	}

	.is-secondary {
		padding-block: 8px 16px;
		border-radius: 18px;
		background: linear-gradient(110deg, rgb(37 37 43 / 55%), rgb(20 20 23 / 55%));
		box-shadow: inset 0 0 0 1px var(--color-border);

		& table {
			border-spacing: 0;
		}

		& thead th {
			height: 40px;
			background: transparent;
		}

		& tbody :is(td, th) {
			height: 64px;
			background: transparent;
			border-radius: 0;
		}

		& tbody tr + tr > * {
			border-top: 1px solid rgb(255 255 255 / 6%);
		}

		& .subject {
			padding-block: 9px;
			font-size: 16px;
			color: var(--color-body);

			& span {
				margin-top: 2px;
			}
		}
	}
}

@media (width <= 64rem) {
	tbody tr {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: auto 1fr auto;
		align-items: center;
		padding: 14px 16px 16px;
		border-radius: 16px;
		background: color-mix(in srgb, var(--color-card) 62%, transparent);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 7%), 0 8px 18px rgb(0 0 0 / 15%);
		overflow-wrap: anywhere;
	}

	.subject {
		grid-column: 1 / -1;
		align-self: start;
		padding-block: 10px 12px;
	}

	.meta {
		align-self: stretch;
		padding-top: 10px;
		border-top: 1px solid var(--color-border);
		font-weight: 500;

		& .meta-label {
			margin-bottom: 4px;
			font-size: 13px;
			font-weight: 400;
			line-height: 18px;
			color: var(--color-secondary);
		}
	}

	.is-secondary tr {
		background: color-mix(in srgb, var(--color-card) 56%, transparent);

		& .subject {
			color: var(--color-body);
		}
	}
}

</style>
