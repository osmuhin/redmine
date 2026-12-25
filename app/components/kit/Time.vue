<template>
	<article class="kit-card kit-stack" data-testid="daily">
		<h2>
			Дневная цель
			<small>DailyTarget</small>
		</h2>

		<h3>Сегодня · {{ formatDate(today) }}</h3>
		<TimeDailyTarget data-testid="today" :minutes="total(entries, today)" :target />
		<h3>Цель достигнута</h3>
		<TimeDailyTarget :minutes="480" :target />

		<TimeMissingTimeBanner
			:minutes="deficit"
			@log="open({ ...emptyDraft(yesterday, issues[1]!.id), minutes: deficit })"
		/>
	</article>

	<article class="kit-card kit-stack">
		<h2>
			Таймер
			<small>Timer</small>
		</h2>

		<TimeTimer data-testid="timer" :seconds :state @start="start" @pause="pause" @stop="finish" />
		<h3>Быстрая запись · #{{ issues[0]!.id }}</h3>
		<TimeQuickTimeEntry data-testid="quick" @add="quick" />

		<div>
			<UiButton icon="clock" data-testid="time-dialog" @click="open(emptyDraft(today))">
				Записать время
			</UiButton>
		</div>
	</article>

	<article class="kit-card kit-wide">
		<h2>
			Трудозатраты
			<small>EntryCard</small>
		</h2>

		<div class="kit-pair">
			<TimeEntryCard
				v-for="entry in entries"
				:key="entry.id"
				:issue="issues.find((i) => i.id === entry.issueId)!"
				:entry
			/>
		</div>
	</article>

	<TimeLogTimeDialog v-model="show" :initial :issues="options" @save="submit" />
</template>

<script setup lang="ts">

import { today, emptyDraft, roundMinutes } from '~/kit/time'
import { createIssues } from '~/kit/issues'
import type { Draft, Entry } from '~/types/time'

const issues = createIssues()
const options = issues.map(({ id, title }) => ({ id, label: '#' + id + ' · ' + title }))
const yesterday = '2026-12-22'
const target = 480
const entries = ref<Entry[]>([])

function save(draft: Draft) {
	entries.value.unshift({ ...draft, id: String(entries.value.length + 1) })
}

function quick(minutes: number) {
	save({ ...emptyDraft(today, issues[0]!.id), minutes })
}

save({ ...emptyDraft(yesterday, issues[1]!.id), minutes: 450 })
quick(315)

const deficit = computed(() => missing(entries.value, [yesterday, today], today, target))

const { seconds, state, start, pause, stop, reset } = useTimer()

const show = ref(false)
const initial = ref(emptyDraft(today))

let fromTimer = false

function open(draft: Draft, timer = false) {
	fromTimer = timer
	initial.value = draft
	show.value = true
}

function finish() {
	open({ ...emptyDraft(today, issues[0]!.id), minutes: roundMinutes(stop()) }, true)
}

function submit(draft: Draft) {
	save(draft)

	if (fromTimer) reset()
}

</script>
