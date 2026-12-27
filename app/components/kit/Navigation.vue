<template>
	<nav class="sticky top-6 self-start md:top-0 md:z-10 md:bg-canvas md:py-2" aria-label="Компоненты UI-кита">
		<div class="max-h-[calc(100dvh-3rem)] space-y-4 overflow-y-auto pr-2 md:hidden" ref="sidebar">
			<div v-for="{ id, title, links } in groups" :key="id">
				<a class="mb-1 block px-3 py-1 text-xs font-semibold text-muted hover:text-primary" :href="'#' + id">{{ title }}</a>

				<a
					class="block rounded-lg px-3 py-2 text-sm text-secondary hover:bg-control hover:text-primary aria-[current]:bg-accent-soft aria-[current]:text-accent"
					v-for="(label, anchor) in links"
					:key="anchor"
					:href="'#' + anchor"
					:aria-current="active === anchor ? 'location' : undefined"
				>
					{{ label }}
				</a>
			</div>
		</div>

		<select class="hidden h-10 w-full rounded-lg bg-control px-3 text-sm md:block" aria-label="Перейти к компоненту" :value="active" @change="navigate">
			<optgroup v-for="{ id, title, links } in groups" :key="id" :label="title">
				<option v-for="(label, anchor) in links" :key="anchor" :value="anchor">{{ label }}</option>
			</optgroup>
		</select>
	</nav>
</template>

<script setup lang="ts">

const props = defineProps<{
	sections: { id: string; title: string; links?: Record<string, string> }[]
}>()

const groups = props.sections.filter(section => section.links)
const sidebar = useTemplateRef('sidebar')
const active = ref('')

function navigate(event: Event) {
	if (!(event.target instanceof HTMLSelectElement)) return

	const id = event.target.value

	if (location.hash === '#' + id) document.getElementById(id)?.scrollIntoView()
	else location.hash = id
}

function revealActiveLink() {
	const menu = sidebar.value
	const link = menu?.querySelector<HTMLElement>('[aria-current]')

	if (menu && link && menu.clientHeight) {
		const top = link.getBoundingClientRect().top - menu.getBoundingClientRect().top

		if (top < 0 || top + link.offsetHeight > menu.clientHeight) menu.scrollTop += top - menu.clientHeight / 2
	}
}

watch(active, revealActiveLink, { flush: 'post' })

onMounted(() => {
	const cards = groups.flatMap(group => Object.keys(group.links ?? {}))
		.map(id => document.getElementById(id))
		.filter(card => card !== null)

	function update() {
		const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
		const target = location.hash.slice(1)
		let current = cards[0]
		let rowTop = -Infinity

		for (const card of cards) {
			const top = card.getBoundingClientRect().top

			if (!atEnd && top > 96) break

			// В одной строке отдаём предпочтение карточке, выбранной по ссылке.
			if (top > rowTop || card.id === target) current = card

			rowTop = top

			// Внизу страницы последние карточки не могут прокрутиться до верхнего края.
			if (atEnd && card.id === target && top >= 0) break
		}

		active.value = current?.id ?? ''
	}

	update()
	window.addEventListener('scroll', update)
	window.addEventListener('resize', update)
	window.addEventListener('resize', revealActiveLink)
	window.addEventListener('hashchange', update)

	onBeforeUnmount(() => {
		window.removeEventListener('scroll', update)
		window.removeEventListener('resize', update)
		window.removeEventListener('resize', revealActiveLink)
		window.removeEventListener('hashchange', update)
	})
})

</script>

<style>

@media (max-width: 48rem) {
	.kit-content :is(article, section)[id] {
		scroll-margin-top: 72px;
	}
}

</style>
