<template>
	<div class="contents" :data-rounding="rounding">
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
					<input class="w-full min-w-0 accent-accent" v-model.number="depth" type="range" min="0" max="25" :aria-valuetext="depth + '%'" />
					<span class="text-right tabular-nums">{{ depth }}%</span>
				</label>

				<label class="mt-3 grid grid-cols-[6rem_1fr_4rem] items-center gap-2 text-sm text-secondary">
					Возврат
					<input class="w-full min-w-0 accent-accent" v-model.number="duration" type="range" min="0" max="1000" step="10" :aria-valuetext="duration + ' мс'" />
					<span class="text-right tabular-nums">{{ duration }} мс</span>
				</label>

				<fieldset class="mt-4">
					<legend class="mb-2 text-sm text-secondary">Скругление</legend>

					<div class="flex flex-wrap gap-1 rounded-xl bg-input p-1">
						<label class="flex-1 cursor-pointer" v-for="(label, value) in profiles" :key="value">
							<input class="peer sr-only" v-model="rounding" type="radio" name="rounding" :value />
							<span class="block rounded-lg px-2 py-2 text-center text-xs text-secondary peer-checked:bg-accent-soft peer-checked:text-link peer-focus-visible:outline-2 peer-focus-visible:outline-accent">{{ label }}</span>
						</label>
					</div>
				</fieldset>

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
const profiles = { soft: 'Слабое', medium: 'Среднее', full: 'Максимальное' }
const rounding = ref<keyof typeof profiles>('medium')

const press = computed(() => ({ intensity: (100 - depth.value) / 100, duration: duration.value }))

const clicks = ref(0)

</script>
