<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="select">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Выпадающие списки
			<code class="text-xs font-normal text-muted">UiSelect</code>
		</h3>

		<div class="grid grid-cols-2 items-start gap-5 sm:grid-cols-1">
			<UiSelect v-model="stage" label="Этап задачи" :options="stages" :disabled="locked" clearable />

			<UiSelect v-model="assignee" label="Исполнитель" :options="assignees" placeholder="Выберите исполнителя" search-label="Поиск по имени" searchable clearable>
				<template #option="{ option }">
					<KitAssignee :person="option" />
				</template>

				<template #selected="{ option }">
					<KitAssignee :person="option" compact />
				</template>
			</UiSelect>

			<UiSelect v-model="priority" label="Приоритет" :options="priorities" clearable :error="priority === null ? 'Укажите приоритет' : undefined">
				<template #option="{ option }">
					<span class="size-2 rounded-full" :class="option.color" aria-hidden="true" />
					{{ option.label }}
				</template>
			</UiSelect>

			<UiSelect v-model="project" label="Проект" :options="[{ id: 1, label: 'Redmine' }]" disabled />
			<UiCheckbox v-model="locked">Заблокировать выбор этапа</UiCheckbox>
		</div>
	</article>
</template>

<script setup lang="ts">

const stages = [
	{ id: 'new', label: 'Новая' },
	{ id: 'paused', label: 'Приостановлена', disabled: true },
	{ id: 'active', label: 'В работе' },
	{ id: 'review', label: 'На проверке' },
	{ id: 'done', label: 'Завершена' }
]

const people = [
	{ id: 0, label: 'Анна Волкова', position: 'Дизайнер интерфейсов', color: 'bg-accent' },
	{ id: 1, label: 'Артём Орлов', position: 'Фронтенд-разработчик', color: 'bg-info' },
	{ id: 2, label: 'Виктор Смирнов', position: 'Руководитель проекта', color: 'bg-success' },
	{ id: 3, label: 'Дарья Павлова', position: 'Системный аналитик', color: 'bg-warning' },
	{ id: 4, label: 'Ирина Белова', position: 'Инженер по тестированию', color: 'bg-danger' },
	{ id: 5, label: 'Михаил Кузнецов', position: 'Бэкенд-разработчик', color: 'bg-info' },
	{ id: 6, label: 'Никита Соколов', position: 'Системный администратор', color: 'bg-accent' },
	{ id: 7, label: 'Ольга Морозова', position: 'Менеджер продукта', color: 'bg-success' },
	{ id: 8, label: 'Сергей Новиков', position: 'Технический директор', color: 'bg-warning' },
	{ id: 9, label: 'Юлия Иванова', position: 'Технический писатель', color: 'bg-danger' }
]

const assignees = [
	{ label: 'Рекомендуемые', options: people.slice(0, 2) },
	{ label: 'Другие сотрудники', options: people.slice(2) }
]

const priorities = [
	{ id: 0, label: 'Низкий', color: 'bg-info' },
	{ id: 1, label: 'Обычный', color: 'bg-success' },
	{ id: 2, label: 'Высокий', color: 'bg-warning' },
	{ id: 3, label: 'Срочный', color: 'bg-danger' }
]

const stage = ref<string | null>('new')
const assignee = ref<number | null>(null)
const priority = ref<number | null>(null)
const project = ref<number | null>(1)
const locked = ref(false)

</script>
