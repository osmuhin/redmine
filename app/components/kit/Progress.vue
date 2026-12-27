<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="progress">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Прогресс
			<code class="text-xs font-normal text-muted">UiProgress</code>
		</h3>

		<div class="flex items-center gap-5">
			<UiProgress class="w-24 shrink-0 sm:w-16" :value label="Круговой индикатор" variant="circular" />

			<div class="min-w-0 flex-1">
				<div class="mb-3 flex items-center justify-between gap-2 text-sm font-medium">
					<span>Готовность задачи</span>
					<span class="tabular-nums">{{ value }}%</span>
				</div>

				<UiProgress :value label="Готовность задачи" />
				<UiProgress class="mt-4" :class="color" :value label="Сегментированный индикатор" variant="segmented" />
			</div>
		</div>

		<div class="mt-5 flex items-center gap-3">
			<UiButton size="sm" variant="text" @click="value = 0">0%</UiButton>
			<input class="min-w-0 flex-1 accent-accent" v-model.number="value" type="range" min="0" max="100" aria-label="Изменить прогресс" />
			<UiButton size="sm" variant="text" @click="value = 100">100%</UiButton>
		</div>
	</article>
</template>

<script setup lang="ts">

const value = ref(65)

const colors = ['text-danger', 'text-orange-400', 'text-warning', 'text-lime-400', 'text-success']

const color = computed(() => colors[Math.max(0, Math.ceil(value.value / 20) - 1)])

</script>
