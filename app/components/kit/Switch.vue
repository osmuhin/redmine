<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="switch">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Переключатели
			<code class="text-xs font-normal text-muted">UiSwitch</code>
		</h3>

		<div class="grid grid-cols-2 gap-6 sm:grid-cols-1">
			<div class="flex flex-col items-start gap-1">
				<UiSwitch v-model="commentsOnly" aria-controls="switch-history">Только комментарии</UiSwitch>
				<UiSwitch v-model="showTime" aria-controls="switch-history">Показывать время</UiSwitch>
				<UiSwitch :model-value="false" disabled>Недоступно</UiSwitch>
				<UiSwitch :model-value="true" disabled>Включено администратором</UiSwitch>
			</div>

			<div class="rounded-xl bg-input p-4" id="switch-history">
				<h4 class="mb-3 text-sm font-medium">История задачи</h4>

				<UiHeightAnimation>
					<ul class="space-y-2 text-sm leading-5 text-secondary">
						<li v-for="entry in history" :key="entry.time">
							<time class="mr-2 text-xs text-muted tabular-nums" v-if="showTime">{{ entry.time }}</time>
							{{ entry.text }}
						</li>
					</ul>
				</UiHeightAnimation>
			</div>
		</div>
	</article>
</template>

<script setup lang="ts">

const commentsOnly = ref(false)
const showTime = ref(true)

const entries = [
	{ time: '10:15', text: 'Статус изменён на «В работе»' },
	{ time: '11:20', text: 'Комментарий · Исправил форму входа', comment: true },
	{ time: '11:45', text: 'Статус изменён на «На проверке»' }
]

const history = computed(() => entries.filter(entry => !commentsOnly.value || entry.comment))

</script>
