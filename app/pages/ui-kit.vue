<template>
	<main class="kit min-h-screen bg-canvas px-6 py-8 text-primary sm:px-4" :data-rounding="rounding">
		<div class="mx-auto max-w-6xl">
			<h1 class="mb-8 text-2xl font-semibold">
				Redmine <span class="mx-2 text-muted">/</span> UI-kit
			</h1>

			<div class="grid grid-cols-[14rem_minmax(0,1fr)] gap-8 md:grid-cols-1">
				<KitNavigation :sections="sections" />

				<div class="kit-content space-y-8">
					<section
						class="scroll-mt-6 space-y-3 target:text-accent"
						v-for="({ id, title, pending }, index) in sections"
						:id="id"
						:key="id"
					>
						<h2 class="text-lg font-semibold">
							<span class="mr-2 font-mono text-sm text-accent">0{{ index + 1 }}</span>
							{{ title }}
						</h2>

						<div class="kit-grid grid grid-cols-2 gap-4 text-primary lg:grid-cols-1">
							<KitPalette v-if="id === 'foundations'" />

							<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="typography" v-if="id === 'foundations'">
								<h3 class="mb-3 text-sm text-muted">Inter · кириллица и латиница</h3>
								<p class="text-2xl font-semibold">Задача #128 · Redmine</p>
								<p class="mt-2">Проверить интерфейс <em>до 18:30</em></p>

								<UiGlass class="mt-5 inline-block rounded-full bg-accent-soft px-4 py-2 text-sm text-link" tag="span">
									На проверке
								</UiGlass>
							</article>

							<KitGlass v-if="id === 'foundations'" />
							<KitProgress v-if="id === 'foundations'" />
							<KitSpinner v-if="id === 'foundations'" />
							<KitBadges v-if="id === 'foundations'" />
							<KitAvatars v-if="id === 'foundations'" />
							<KitHeightAnimation v-if="id === 'foundations'" />

							<KitClickable v-model:rounding="rounding" v-if="id === 'controls'" v-slot="{ press }">
								<KitMagnetic :press />
								<KitButtons :press />
								<KitCheckbox />
								<KitSwitch />
								<KitRadio />
								<KitSegments />
								<KitTooltip />
								<KitDropdown />
								<KitTabs />
								<KitToast />
							</KitClickable>

							<KitInput v-if="id === 'forms'" />
							<KitSelect v-if="id === 'forms'" />
							<KitCalendar v-if="id === 'forms'" />
							<KitValidation v-if="id === 'forms'" />
							<KitModal v-if="id === 'forms'" />
						</div>

						<p class="text-sm text-muted" v-if="pending">К переносу — {{ pending }}</p>
					</section>
				</div>
			</div>
		</div>

		<DevOnly>
			<DevScreenSize />
		</DevOnly>
	</main>
</template>

<script setup lang="ts">

useHead({ title: 'UI-kit · Redmine', htmlAttrs: { lang: 'ru' } })

const rounding = ref<'soft' | 'full'>('soft')

const sections: { id: string; title: string; pending?: string; links?: Record<string, string> }[] = [
	{
		id: 'foundations',
		title: 'Основа',
		links: {
			palette: 'Палитра',
			typography: 'Типографика',
			glass: 'UiGlass',
			progress: 'UiProgress',
			spinner: 'UiSpinner',
			badges: 'UiBadge',
			avatar: 'UiAvatar',
			skeleton: 'UiSkeleton',
			'height-animation': 'UiHeightAnimation'
		}
	},
	{
		id: 'controls',
		title: 'Элементы управления',
		pending: 'Статус и приоритет, фильтры',
		links: {
			clickable: 'UiClickable',
			magnetic: 'UiMagnetic',
			buttons: 'UiButton',
			checkbox: 'UiCheckbox',
			switch: 'UiSwitch',
			radio: 'UiRadio',
			segments: 'UiSegmentedControl',
			slider: 'UiSlider',
			tooltip: 'UiTooltip',
			dropdown: 'UiDropdown',
			tabs: 'UiTabs',
			toast: 'UiToast'
		}
	},
	{ id: 'issues', title: 'Задачи и навигация', pending: 'Наблюдатели, навигация, список задач, действия с задачей' },
	{
		id: 'forms',
		title: 'Формы и диалоги',
		pending: 'Поля задачи, комментарии',
		links: { input: 'UiInput', select: 'UiSelect', calendar: 'UiDatePicker', validation: 'Валидация формы', modal: 'UiModal' }
	},
	{ id: 'time', title: 'Учёт времени', pending: 'Дневная цель, таймер, трудозатраты' }
]

</script>
