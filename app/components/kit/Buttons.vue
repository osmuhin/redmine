<template>
	<article class="@container col-span-full scroll-mt-6 space-y-6 rounded-xl border border-border bg-panel p-5 sm:p-4" id="buttons">
		<h3 class="flex items-center justify-between font-semibold">
			Кнопки
			<code class="text-xs font-normal text-muted">UiButton</code>
		</h3>

		<div class="grid grid-cols-[6rem_repeat(4,minmax(0,1fr))] items-center justify-items-center gap-y-3 text-sm text-secondary @max-[34rem]:hidden">
			<span />
			<span v-for="state in states" :key="state">{{ state }}</span>
		</div>

		<div class="grid grid-cols-[6rem_repeat(4,minmax(0,1fr))] items-center justify-items-center gap-y-3 @max-[34rem]:grid-cols-2 @max-[34rem]:border-t @max-[34rem]:border-border @max-[34rem]:pt-4" v-for="(label, variant) in variants" :key="variant">
			<code class="justify-self-start text-sm text-muted @max-[34rem]:col-span-full">{{ variant }}</code>

			<div class="grid justify-items-center gap-2" v-for="(state, key) in states" :key="key">
				<span class="hidden text-xs text-secondary @max-[34rem]:block">{{ state }}</span>
				<UiButton v-bind="press" :variant :class="{ 'bg-(--button-hover)': key === 'hover' }" :disabled="key === 'disabled'" :loading="key === 'loading'" @click="last = label">{{ label }}</UiButton>
			</div>
		</div>

		<div class="space-y-4 border-t border-border pt-5">
			<h4 class="text-sm text-secondary">Размеры и иконки</h4>

			<div class="flex flex-wrap items-center gap-3">
				<div class="flex items-center gap-2" v-for="size in sizes" :key="size">
					<UiButton v-bind="press" icon="plus" :size @click="last = size">Создать</UiButton>
					<UiButton v-bind="press" icon="ellipsis-horizontal" variant="secondary" :size :aria-label="'Ещё · ' + size" @click="last = 'Ещё · ' + size" />
				</div>
			</div>

			<h4 class="text-sm text-secondary">Контур, ссылка и загрузка</h4>

			<div class="flex flex-wrap items-center gap-3">
				<UiButton v-bind="press" outline icon="check" :loading="saving" @click="save">Сохранить</UiButton>
				<UiButton v-bind="press" outline variant="danger" icon="trash" @click="last = 'Удалить'">Удалить</UiButton>
				<UiButton v-bind="press" variant="text" to="/ui-kit#glass" icon="arrow-up">К стеклу</UiButton>
				<UiButton v-bind="press" variant="secondary" href="#palette" disabled @click="last = 'Недоступно'">Недоступно</UiButton>
			</div>

			<p class="text-sm text-muted">Последнее действие · <output class="text-secondary">{{ last }}</output></p>
		</div>
	</article>
</template>

<script setup lang="ts">

defineProps<{ press: { intensity: number; duration: number } }>()

const variants = {
	primary: 'Сохранить',
	secondary: 'Отмена',
	accent: 'Следить',
	danger: 'Удалить',
	text: 'Подробнее'
}

const states = { normal: 'Обычная', hover: 'Наведение', disabled: 'Отключена', loading: 'Загрузка' }
const sizes = ['sm', 'base', 'lg'] as const
const last = ref('—')
const saving = ref(false)

let timer: ReturnType<typeof setTimeout>

function save() {
	saving.value = true
	last.value = 'Сохранение…'

	timer = setTimeout(() => {
		saving.value = false
		last.value = 'Сохранено'
	}, 1500)
}

onUnmounted(() => clearTimeout(timer))

</script>
