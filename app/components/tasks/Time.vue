<template>
	<div class="my-5 grid items-center gap-4 border-y border-border py-5 xl:grid-cols-[1fr_1.12fr] md:grid-cols-1 sm:my-4 sm:py-4" :class="issue ? 'grid-cols-[1fr_1.3fr]' : 'grid-cols-[1fr_auto_1.9fr_auto]'">
		<div>
			<h2 class="mb-3 flex items-center justify-between gap-3 text-[17px] leading-6 font-semibold whitespace-nowrap">
				Прогресс и время
				<span class="text-accent">{{ progress === null ? '—' : progress + '%' }}</span>
			</h2>

			<UiProgress v-if="progress !== null" label="Готовность задачи" :value="progress" />
		</div>

		<dl class="flex gap-5 border-x border-border px-4 xl:gap-16 xl:border-r-0 lg:px-3 md:grid md:grid-cols-2 md:gap-3 md:border-0 md:px-0">
			<div v-for="(value, label) in time" :key="label">
				<dt class="mb-1 text-sm leading-5 text-secondary">{{ label }}</dt>
				<dd class="text-lg leading-6 font-semibold whitespace-nowrap">{{ value }}</dd>
			</div>
		</dl>

		<div class="flex items-center justify-between gap-3 sm:gap-2 xs:flex-wrap" v-if="!issue">
			<span class="flex items-center gap-2 text-2xl font-bold tabular-nums lg:text-xl sm:gap-1.5">
				<Icon name="heroicons:clock" size="22" aria-hidden="true" />
				00:00:00
			</span>

			<UiButton class="px-3 text-sm whitespace-nowrap lg:text-[13px] md:min-h-11 xs:w-full" icon="play-solid">Запустить таймер</UiButton>
		</div>

		<div class="flex items-center gap-2 border-l border-border pl-4 lg:pl-3 md:border-0 md:pl-0 sm:flex-col" v-if="!issue">
			<div class="flex gap-1.5 sm:w-full">
				<UiButton class="px-2 text-[13px] whitespace-nowrap md:min-h-10 sm:flex-1" v-for="interval in ['+15 мин', '+30 мин', '+1 ч']" :key="interval" variant="accent" size="sm">{{ interval }}</UiButton>
			</div>

			<UiButton class="px-2.5 text-sm whitespace-nowrap lg:text-[13px] md:min-h-11 md:text-sm sm:w-full" variant="secondary">
				<span class="hidden sm:flex"><Icon name="heroicons:plus" size="16" aria-hidden="true" /></span>
				Записать время
			</UiButton>
		</div>
	</div>
</template>

<script setup lang="ts">

import type { IssueDetails } from '#shared/types/issue'
import { taskHours } from '~/utils/taskPreview'

const props = defineProps<{ issue?: IssueDetails }>()

const progress = computed(() => props.issue ? props.issue.progress : 35)

const time = computed(() => props.issue
	? { Затрачено: taskHours(props.issue.spentHours), Оценка: taskHours(props.issue.estimatedHours) }
	: { Затрачено: '2 ч 45 мин', Оценка: '8 ч' })

</script>
