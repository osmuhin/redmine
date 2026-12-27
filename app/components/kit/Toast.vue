<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="toast">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Уведомления
			<code class="text-xs font-normal text-muted">UiToast</code>
		</h3>

		<div class="flex flex-wrap gap-3">
			<UiButton v-for="{ button, ...message } in examples" :key="message.status" variant="secondary" @click="toast.add(message)">
				{{ button }}
			</UiButton>

			<UiButton variant="accent" @click="save">Загрузка</UiButton>
			<UiButton variant="text" @click="toast.close()">Закрыть все</UiButton>
		</div>

		<p class="mt-4 text-xs leading-5 text-muted">Наведите курсор для паузы или смахните уведомление вправо. F8 переводит фокус к уведомлениям.</p>
	</article>
</template>

<script setup lang="ts">

import { useToastManager } from 'reka-ui'

const toast = useToastManager()

const examples = [
	{ button: 'Информация', status: 'info', title: 'Доступно обновление', description: 'Обновите страницу, чтобы увидеть изменения.' },
	{ button: 'Успех', status: 'success', title: 'Ссылка скопирована' },
	{ button: 'Предупреждение', status: 'warning', title: 'Остались несохранённые изменения' },
	{ button: 'Ошибка', status: 'error', title: 'Нет соединения', description: 'Проверьте подключение к интернету.' }
]

function save() {
	const request = new Promise(resolve => setTimeout(resolve, 1500))

	toast.promise(request, {
		loading: 'Сохраняем изменения…',
		success: 'Изменения сохранены',
		error: 'Не удалось сохранить изменения'
	})
}

</script>
