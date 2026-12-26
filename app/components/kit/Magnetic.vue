<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="magnetic">
		<h3 class="flex items-center justify-between font-semibold">
			Притяжение
			<code class="text-xs font-normal text-muted">UiMagnetic</code>
		</h3>

		<p class="mt-3 text-sm leading-normal text-secondary">Подведите курсор к кнопке или звезде, затем отведите его в сторону.</p>

		<div class="mt-4 grid grid-cols-2 place-items-center rounded-xl bg-input py-16">
			<UiMagnetic :radius :strength>
				<UiButton v-bind="press" icon="plus" @click="clicks++">Нажать · {{ clicks }}</UiButton>
			</UiMagnetic>

			<UiMagnetic :radius :strength>
				<UiGlass class="grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
					<Icon name="heroicons:star-solid" size="26" aria-hidden="true" />
				</UiGlass>
			</UiMagnetic>
		</div>

		<div class="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 lg:grid-cols-1">
			<label class="grid grid-cols-[5rem_1fr_4rem] items-center gap-2 text-sm text-secondary">
				Радиус
				<input class="w-full min-w-0 accent-accent" v-model.number="radius" type="range" min="10" max="160" step="5" />
				<span class="text-right tabular-nums">{{ radius }} px</span>
			</label>

			<label class="grid grid-cols-[5rem_1fr_4rem] items-center gap-2 text-sm text-secondary">
				Сила
				<input class="w-full min-w-0 accent-accent" v-model.number="strength" type="range" min="0" max="32" />
				<span class="text-right tabular-nums">{{ strength }} px</span>
			</label>
		</div>
	</article>
</template>

<script setup lang="ts">

defineProps<{ press: { intensity: number; duration: number } }>()

const radius = ref(80)
const strength = ref(16)
const clicks = ref(0)

</script>
