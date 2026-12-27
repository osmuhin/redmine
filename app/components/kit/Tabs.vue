<template>
	<article class="col-span-full min-w-0 scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="tabs">
		<h3 class="mb-3 flex items-center justify-between gap-2 font-semibold">
			Вкладки
			<code class="text-xs font-normal text-muted">UiTabs</code>
		</h3>

		<UiTabs v-model="current" label="Настройки" :items>
			<template #profile>
				<div class="flex items-center gap-3">
					<UiAvatar class="size-10 bg-success text-sm" name="Ольга Морозова" aria-hidden="true" />

					<div class="text-sm leading-5">
						Ольга Морозова
						<p class="text-xs leading-5 text-muted">Менеджер продукта</p>
					</div>
				</div>
			</template>

			<template #appearance>
				<UiSwitch v-model="compact">Компактный режим</UiSwitch>
			</template>

			<template #notifications>
				<div class="grid justify-items-start gap-2">
					<UiCheckbox v-model="email">Уведомления по почте</UiCheckbox>
					<UiCheckbox v-model="push">Уведомления в браузере</UiCheckbox>
					<UiCheckbox v-model="digest">Еженедельная сводка</UiCheckbox>
				</div>
			</template>
		</UiTabs>
	</article>
</template>

<script setup lang="ts">

const current = ref('profile')
const compact = ref(false)
const email = ref(true)
const push = ref(false)
const digest = ref(true)

const items = [
	{ value: 'profile', label: 'Профиль' },
	{ value: 'appearance', label: 'Оформление' },
	{ value: 'access', label: 'Доступ', disabled: true },
	{ value: 'notifications', label: 'Уведомления' }
]

</script>
