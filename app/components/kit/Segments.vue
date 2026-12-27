<template>
	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="segments">
		<h3 class="mb-5 flex flex-wrap items-center justify-between gap-2 font-semibold">
			Сегменты
			<code class="text-xs font-normal text-muted">UiSegmentedControl</code>
		</h3>

		<UiSegmentedControl v-model="period" label="Период" name="period" :options />
	</article>

	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="slider">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Ползунок
			<code class="text-xs font-normal text-muted">UiSlider</code>
		</h3>

		<label class="grid grid-cols-[1fr_auto] gap-2 text-sm text-secondary">
			Громкость
			<span class="text-primary tabular-nums">{{ volume }}%</span>
			<UiSlider class="col-span-full" v-model="volume" step="5" :aria-valuetext="volume + '%'" />
		</label>
	</article>
</template>

<script setup lang="ts">

const period = ref('week')

const options = [
	{ value: 'day', label: 'День' },
	{ value: 'week', label: 'Неделя' },
	{ value: 'month', label: 'Месяц' },
	{ value: 'year', label: 'Год', disabled: true }
]

const volume = ref(65)

</script>
