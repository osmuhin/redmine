<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="alert">
		<h3 class="mb-4 flex flex-wrap items-center justify-between gap-2 font-semibold">
			Встроенные сообщения
			<code class="text-xs font-normal text-muted">UiAlert</code>
		</h3>

		<UiSwitch v-model="show" aria-controls="alert-examples">Показывать сообщения</UiSwitch>

		<div id="alert-examples">
			<UiAlert class="mt-3" type="info" :show>
				Запланированы технические работы.
				<p class="mt-1" v-if="details">В воскресенье с 02:00 до 03:00 сервис будет недоступен.</p>

				<template #actions>
					<UiButton size="sm" variant="secondary" :aria-expanded="details" @click="details = !details">
						{{ details ? 'Скрыть подробности' : 'Подробнее' }}
					</UiButton>
				</template>
			</UiAlert>

			<UiAlert class="mt-3" type="success" :show>Изменения сохранены.</UiAlert>
			<UiAlert class="mt-3" type="warning" :show>Срок действия ссылки истекает через 5 минут.</UiAlert>
			<UiAlert class="mt-3" type="error" :show>Не удалось загрузить файл. Проверьте соединение и попробуйте ещё раз.</UiAlert>
		</div>
	</article>
</template>

<script setup lang="ts">

const show = ref(true)
const details = ref(false)

</script>
