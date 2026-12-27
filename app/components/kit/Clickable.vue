<template>
	<div class="contents">
		<article class="col-span-full grid scroll-mt-6 grid-cols-2 gap-x-8 rounded-xl border border-border bg-panel p-5 lg:grid-cols-1" id="clickable">
			<h3 class="col-span-full mb-5 flex items-center justify-between font-semibold">
				Нажатие
				<code class="text-xs font-normal text-muted">UiClickable</code>
			</h3>

			<div>
				<div class="flex flex-wrap items-center gap-4 text-sm">
					<UiClickable v-bind="press" class="rounded-(--ui-radius-sm) bg-accent px-4 py-3 font-semibold text-on-accent" @click="clicks++">Нажать</UiClickable>
					<UiClickable v-bind="press" class="text-link hover:underline" to="/ui-kit#glass" user-select>К примеру стекла ↑</UiClickable>
				</div>

				<div class="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted">
					<UiClickable v-bind="press" class="rounded-(--ui-radius-sm) bg-control px-4 py-3" disabled @click="clicks++">Недоступно</UiClickable>
					<UiClickable v-bind="press" href="#palette" disabled @click="clicks++">Отключённая ссылка</UiClickable>
				</div>
			</div>

			<div class="lg:mt-5">
				<label class="grid grid-cols-[6rem_1fr_4rem] items-center gap-2 text-sm text-secondary">
					Глубина
					<UiSlider v-model="depth" min="0" max="25" :aria-valuetext="depth + '%'" />
					<span class="text-right tabular-nums">{{ depth }}%</span>
				</label>

				<label class="mt-3 grid grid-cols-[6rem_1fr_4rem] items-center gap-2 text-sm text-secondary">
					Возврат
					<UiSlider v-model="duration" min="0" max="1000" step="10" :aria-valuetext="duration + ' мс'" />
					<span class="text-right tabular-nums">{{ duration }} мс</span>
				</label>

				<UiSegmentedControl class="mt-4" v-model="rounding" name="rounding" label="Скругление" :options="profiles" />

				<p class="mt-4 text-xs leading-normal text-muted">Настройки действуют и на кнопки ниже.</p>
			</div>

			<p class="col-span-full mt-5 border-t border-border pt-4 text-sm text-secondary">
				Нажатий · <output class="font-semibold text-primary">{{ clicks }}</output>
			</p>
		</article>

		<slot :press />
	</div>
</template>

<script setup lang="ts">

const depth = ref(5)
const duration = ref(200)

const profiles = [
	{ value: 'soft', label: 'Слабое' },
	{ value: 'full', label: 'Полностью круглое' }
] as const

const rounding = defineModel<(typeof profiles)[number]['value']>('rounding', { required: true })

const press = computed(() => ({ intensity: (100 - depth.value) / 100, duration: duration.value }))

const clicks = ref(0)

</script>
