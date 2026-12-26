<template>
	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="glass">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Блик по краю
			<code class="text-xs font-normal text-muted">UiGlass</code>
		</h3>

		<UiGlass class="rounded-2xl bg-linear-to-br from-accent-soft to-raised p-5" :glare-angle="angle" :glare-intensity="intensity">
			<p class="text-sm text-secondary">Проект · Redmine</p>
			<p class="mt-2 text-lg font-semibold">Обновить интерфейс</p>
		</UiGlass>

		<label class="mt-5 grid grid-cols-[7rem_1fr_3rem] items-center gap-2 text-sm text-secondary">
			Угол
			<input class="w-full min-w-0 accent-accent" v-model.number="angle" type="range" min="0" max="360" />
			<span class="text-right tabular-nums">{{ angle }}°</span>
		</label>

		<label class="mt-3 grid grid-cols-[7rem_1fr_3rem] items-center gap-2 text-sm text-secondary">
			Интенсивность
			<input class="w-full min-w-0 accent-accent" v-model.number="intensity" type="range" min="0" max="4" step="0.1" />
			<span class="text-right tabular-nums">×{{ intensity }}</span>
		</label>
	</article>
</template>

<script setup lang="ts">

const angle = ref(10)
const intensity = ref(1)

</script>
