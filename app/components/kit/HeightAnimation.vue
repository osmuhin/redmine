<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="height-animation">
		<h3 class="mb-5 flex flex-wrap items-center justify-between gap-2 font-semibold">
			Анимация высоты
			<code class="text-xs font-normal text-muted">UiHeightAnimation</code>
		</h3>

		<div class="flex flex-wrap items-center gap-3">
			<UiButton size="sm" :aria-expanded="expanded" aria-controls="height-example" @click="expanded = !expanded">
				{{ expanded ? 'Свернуть' : 'Развернуть' }}
			</UiButton>

			<UiButton size="sm" variant="secondary" :disabled="!expanded" @click="details = !details">
				{{ details ? 'Скрыть детали' : 'Показать детали' }}
			</UiButton>

			<label class="ml-auto flex items-center gap-3 text-sm text-secondary sm:ml-0 sm:w-full">
				Длительность
				<input class="w-32 min-w-0 flex-1 accent-accent" v-model.number="duration" type="range" min="0" max="1000" step="10" />
				<span class="w-16 shrink-0 text-right tabular-nums">{{ duration }} мс</span>
			</label>
		</div>

		<UiHeightAnimation class="mt-4 rounded-lg bg-card" id="height-example" :transition-duration="duration">
			<Transition name="reveal">
				<div class="p-4 text-sm leading-5" v-if="expanded">
					<p class="font-semibold">Задача #128 · Обновить интерфейс</p>

					<Transition name="reveal">
						<div class="mt-3 space-y-2 border-t border-border pt-3 text-secondary" v-if="details">
							<p>Проверить отображение кнопок на узких экранах и переходы между состояниями.</p>
							<p>Срок · сегодня до 18:30</p>
						</div>
					</Transition>
				</div>
			</Transition>
		</UiHeightAnimation>

		<p class="mt-4 border-t border-border pt-4 text-sm text-muted">Следующая задача · Проверить форму комментария</p>
	</article>
</template>

<script setup lang="ts">

const expanded = ref(true)
const details = ref(false)
const duration = ref(250)

</script>

<style scoped>

@media (prefers-reduced-motion: no-preference) {
	.reveal-enter-active,
	.reveal-leave-active {
		transition: opacity var(--height-duration) ease, translate var(--height-duration) ease;
	}

	.reveal-enter-active {
		transition-delay: calc(.5 * var(--height-duration));
		transition-duration: min(200ms, var(--height-duration));
	}

	.reveal-enter-from,
	.reveal-leave-to {
		opacity: 0;
		translate: 0 -6px;
	}
}

</style>
