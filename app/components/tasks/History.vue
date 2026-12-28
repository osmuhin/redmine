<template>
	<section aria-labelledby="history-title">
		<div class="flex flex-wrap items-center gap-4 border-b border-border pb-4 sm:gap-3 xs:gap-x-1">
			<div>
				<h2 class="text-xl leading-7 font-semibold sm:text-lg" id="history-title">История</h2>
				<p class="mt-1 text-sm leading-5 text-secondary md:hidden">Изменения и комментарии</p>
			</div>

			<UiSwitch class="ml-auto min-h-10 flex-row-reverse gap-3 rounded-(--ui-radius-base) bg-highlight px-3 text-sm text-body inset-ring inset-ring-border sm:text-[13px] xs:gap-1.5 xs:px-1.5 xs:text-xs" v-model="hideChanges">
				Скрыть изменения
			</UiSwitch>

			<UiButton class="text-sm sm:min-h-11 sm:w-full" variant="secondary" icon="plus">Добавить комментарий</UiButton>
		</div>

		<ol>
			<li class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 py-5 sm:gap-y-3 sm:py-4" v-for="entry in history" :key="entry.date">
				<UiAvatar class="row-span-2 size-9 self-start sm:row-span-1" :class="entry.author === 'Мария Соколова' ? 'bg-accent/25 text-link' : 'bg-info/20 text-info'" :name="entry.author" aria-hidden="true" />

				<div class="flex items-center gap-3 sm:block">
					<strong class="font-semibold">{{ entry.author }}</strong>
					<span class="text-secondary sm:hidden" aria-hidden="true">·</span>
					<span class="text-[13px] leading-5 text-secondary sm:block">{{ entry.date }}</span>
				</div>

				<div class="text-body sm:col-span-full">
					<p>{{ entry.message }}</p>

					<div class="mt-3 flex items-center gap-3 rounded-(--ui-radius-base) bg-highlight px-4 py-3 text-sm leading-5 font-semibold inset-ring inset-ring-border sm:gap-2 xs:px-2" v-if="entry.change && !hideChanges">
						<span class="mr-10 font-normal text-secondary sm:mr-auto">Статус</span>
						{{ entry.change.from }}
						<Icon name="heroicons:arrow-right" size="16" aria-hidden="true" />
						{{ entry.change.to }}
					</div>
				</div>
			</li>
		</ol>

		<div class="flex justify-end border-t border-border pt-5 sm:pt-4">
			<UiButton class="text-sm sm:min-h-11 sm:w-full" variant="secondary" icon="plus">Добавить комментарий</UiButton>
		</div>
	</section>
</template>

<script setup lang="ts">

const hideChanges = ref(false)

const history = [
	{
		author: 'Мария Соколова',
		date: '23 дек. 2026, 10:24',
		message: 'Проверила воспроизведение: токен сбрасывается после обновления сессии. Добавила лог ответа API.',
		change: { from: 'Новая', to: 'В работе' }
	},
	{ author: 'Александр Иванов', date: '22 дек. 2026, 18:12', message: 'Добавил описание сценария и приложил файлы для диагностики.' },
	{ author: 'Иван Петров', date: '22 дек. 2026, 17:48', message: 'Проверил шлюз API. После обновления сессии запрос уходит со старым токеном. Изучаю обновление токена в middleware.' },
	{ author: 'Мария Соколова', date: '22 дек. 2026, 15:10', message: 'Сценарий повторяется в production и staging. Шаги воспроизведения добавила в описание.' },
	{ author: 'Иван Петров', date: '21 дек. 2026, 16:20', message: 'Нужен лог ответа 401 и время истечения токена. Без них не локализовать сбой.' },
	{ author: 'Александр Иванов', date: '21 дек. 2026, 11:05', message: 'В интеграции с порталом появились отказы авторизации после 15–20 минут работы.' },
	{ author: 'Александр Иванов', date: '21 дек. 2026, 09:16', message: 'Создал задачу' }
]

</script>

<style scoped>

li + li {
	background: linear-gradient(var(--color-border) 0 0) top right / calc(100% - 48px) 1px no-repeat;

	@media (width <= 40rem) {
		background-size: 100% 1px;
	}
}

</style>
