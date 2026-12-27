<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="modal">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Модальное окно
			<code class="text-xs font-normal text-muted">UiModal</code>
		</h3>

		<div class="flex flex-wrap items-center justify-between gap-4">
			<div>
				<p class="text-sm text-muted">Текущий проект</p>
				<p class="mt-1.5 font-medium" aria-live="polite">{{ project.label }}</p>
			</div>

			<UiButton variant="accent" @click="edit">Сменить проект</UiButton>
		</div>

		<UiModal v-model="open" title="Выбор проекта">
			<UiSelect v-model="choice" label="Проект" :options="projects" searchable search-label="Поиск по проектам" />

			<template #footer>
				<UiButton variant="text" @click="open = false">Отмена</UiButton>
				<UiButton @click="save">Выбрать</UiButton>
			</template>
		</UiModal>
	</article>
</template>

<script setup lang="ts">

const projects = [
	{ id: 1, label: 'Корпоративный портал' },
	{ id: 2, label: 'Мобильное приложение' },
	{ id: 3, label: 'Дизайн-система' },
	{ id: 4, label: 'База знаний' }
]

const open = ref(false)
const project = ref(projects[0]!)
const choice = ref<number | null>(project.value.id)

function edit() {
	choice.value = project.value.id
	open.value = true
}

function save() {
	const selected = projects.find(item => item.id === choice.value)

	if (selected) project.value = selected

	open.value = false
}

</script>
