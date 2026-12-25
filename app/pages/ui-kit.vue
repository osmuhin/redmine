<template>
	<main class="kit">
		<header class="kit-bar">
			<div class="kit-brand">
				<i><Icon name="heroicons:square-3-stack-3d-solid" size="24" /></i>
				Redmine
				<span>/</span>
				UI-kit
			</div>

			<div class="kit-actions" @pointerdown="rememberField" @keydown="editing = null" @change="restoreField">
				<UiSwitch v-model="rounded" data-testid="rounded">Круглые элементы</UiSwitch>
				<UiSwitch v-model="glare" data-testid="glare">Блик по краю</UiSwitch>
				<UiButton variant="text" icon="arrow-path" data-testid="reset" @click="reset">Сбросить</UiButton>
			</div>
		</header>

		<div class="kit-layout">
			<nav class="kit-nav" aria-label="Разделы" :class="{ expanded }">
				<button :aria-expanded="expanded" @click="expanded = !expanded">
					Разделы
					<Icon name="heroicons:chevron-down" />
				</button>

				<a
					v-for="[id, label, icon] in sections"
					:key="id"
					:href="'#' + id"
					:aria-current="id === active ? 'location' : undefined"
					@click="expanded = false"
				>
					<Icon :name="'heroicons:' + icon" size="18" />
					{{ label }}
				</a>
			</nav>

			<div class="kit-content" :key="revision">
				<section v-for="([id, title], i) in sections" :key="id" :id="id">
					<h1>
						<span>0{{ i + 1 }}</span>
						{{ title }}
					</h1>

					<div class="kit-grid">
						<template v-if="id === 'foundations'">
							<KitFoundations />
							<KitGlass />
							<KitProgress />
						</template>

						<template v-if="id === 'controls'">
							<KitButtons />
							<KitSelection />
							<KitBadges />
							<KitFilters />
						</template>

						<template v-if="id === 'issues'">
							<KitWatchers />
							<KitNavigation />
							<KitIssueList />
							<KitActions />
						</template>

						<template v-if="id === 'forms'">
							<KitFields />
							<KitSelectExample />
							<KitCalendar />
							<KitIssueFields />
							<KitModalExample />
							<KitComment />
						</template>

						<template v-if="id === 'time'">
							<KitTime />
						</template>
					</div>
				</section>
			</div>
		</div>
	</main>
</template>

<script setup lang="ts">

const sections = [
	['foundations', 'Основа', 'squares-2x2'],
	['controls', 'Элементы управления', 'adjustments-horizontal'],
	['issues', 'Задачи и навигация', 'clipboard-document-check'],
	['forms', 'Формы и диалоги', 'rectangle-stack'],
	['time', 'Учёт времени', 'clock']
] as const

const rounded = ref(false)
const glare = ref(true)
const revision = ref(0)

const active = ref('foundations')
const expanded = ref(false)

useHead({
	title: 'UI-kit · Redmine',
	htmlAttrs: { 'data-rounded': () => String(rounded.value), 'data-glare': () => String(glare.value) }
})

// A pointer on a theme switch should not end an edit elsewhere in the catalog.
let editing: HTMLInputElement | HTMLTextAreaElement | null = null

function rememberField(event: PointerEvent) {
	const field = document.activeElement

	editing =
		event.target instanceof Element &&
		event.target.closest('.ui-switch') &&
		(field instanceof HTMLTextAreaElement ||
			(field instanceof HTMLInputElement && field.selectionStart !== null))
			? field
			: null
}

function restoreField() {
	editing?.focus({ preventScroll: true })
	editing = null
}

function reset() {
	rounded.value = false
	glare.value = true
	revision.value++
}

function track() {
	const current = sections
		.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 150)
		.at(-1)

	active.value = current?.[0] ?? 'foundations'
}

onMounted(() => {
	track()
	window.addEventListener('scroll', track, { passive: true })
})

onUnmounted(() => window.removeEventListener('scroll', track))

</script>
