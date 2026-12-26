<template>
	<article class="col-span-full scroll-mt-6 space-y-6 rounded-xl border border-border bg-panel p-5 sm:p-4" id="palette">
		<header class="flex items-center justify-between gap-2">
			<h3 class="font-semibold">Палитра</h3>
			<code class="text-xs text-muted">--color-*</code>
		</header>

		<div v-for="{ id, title, colors } in groups" :key="id">
			<h4 class="mb-3 text-sm font-medium text-secondary">{{ title }}</h4>

			<ul class="grid gap-3" :class="id === 'borders' ? 'grid-cols-3 sm:grid-cols-1' : 'grid-cols-6 lg:grid-cols-3 sm:grid-cols-2'">
				<li v-for="name in colors" :key="name" :title="'--color-' + name" :style="{ '--sample': 'var(--color-' + name + ')' }">
					<div class="mb-2 flex h-16 overflow-hidden rounded-lg border border-border" data-swatch>
						<template v-if="id === 'borders'">
							<div class="flex-1" v-for="base in ['canvas', 'panel']" :key="base" :class="base === 'canvas' ? 'bg-canvas' : 'bg-panel'">
								<div class="grid h-full place-items-center bg-(--sample) font-mono text-xs text-secondary">{{ base }}</div>
							</div>
						</template>

						<div class="grid flex-1 place-items-center text-3xl font-semibold text-(color:--sample)" v-else-if="id === 'text'" :class="name === 'on-accent' ? 'bg-accent' : 'bg-canvas'">Аа</div>

						<div class="flex-1 bg-(--sample)" v-else />
					</div>

					<code class="block text-sm">{{ name }}</code>
					<code class="mt-1 block text-xs text-muted">{{ hex[name] }}</code>
				</li>
			</ul>
		</div>
	</article>
</template>

<script setup lang="ts">

const groups = [
	{ id: 'surfaces', title: 'Поверхности', colors: ['canvas', 'panel', 'raised', 'card', 'input', 'control'] },
	{ id: 'text', title: 'Текст и ссылки', colors: ['primary', 'body', 'secondary', 'muted', 'link', 'on-accent'] },
	{ id: 'accents', title: 'Акценты', colors: ['accent', 'accent-soft', 'success', 'warning', 'danger', 'info'] },
	{ id: 'borders', title: 'Границы и подсветка', colors: ['border', 'border-strong', 'highlight'] }
]

const hex = ref<Record<string, string>>({})

onMounted(() => {
	const styles = getComputedStyle(document.documentElement)

	for (const { colors } of groups) {
		for (const name of colors) {
			hex.value[name] = styles.getPropertyValue('--color-' + name).trim().toUpperCase()
		}
	}
})

</script>
