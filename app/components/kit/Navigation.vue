<template>
	<article class="kit-card kit-wide kit-stack" data-testid="navigation">
		<h2>
			Навигация
			<small>NavigationMainNav · NavigationIssueTabs</small>
		</h2>

		<NavigationMainNav v-model="section" :items />
		<output>Выбран раздел «{{ section }}»</output>
		<NavigationIssueTabs v-model="tab" :items="tabs" />
		<p role="tabpanel">{{ panels[tab] }}</p>
	</article>
</template>

<script setup lang="ts">

const items = ['Консультации', 'Обучение', 'Превышения', 'Трудозатраты', 'Мои задачи'].map((label) => ({
	id: label,
	label
}))

const section = ref('Мои задачи')
const tab = ref('details')

const tabs = [
	{ id: 'details', label: 'Описание' },
	{ id: 'subtasks', label: 'Подзадачи', count: 2 },
	{ id: 'related', label: 'Связанные', count: 2 },
	{ id: 'watchers', label: 'Наблюдатели', count: 2 }
]

const panels: Record<string, string> = {
	details: 'Исправить авторизацию через API',
	subtasks: '#1843 · Проверить токен, #1844 · Обновить тесты',
	watchers: 'Мария Соколова, Иван',
	related: '#1772 · Сессии, #1773 · Вход'
}

</script>
