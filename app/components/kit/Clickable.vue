<template>
	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="clickable">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Нажатие
			<code class="text-xs font-normal text-muted">UiClickable</code>
		</h3>

		<div class="flex flex-wrap items-center gap-4 text-sm">
			<UiClickable class="rounded-lg bg-accent px-4 py-3 font-semibold text-on-accent" @click="clicks++">Нажать</UiClickable>
			<UiClickable class="text-link hover:underline" to="/ui-kit#glass" user-select>К примеру стекла ↑</UiClickable>
		</div>

		<div class="mt-4 flex flex-wrap items-center gap-4 text-sm text-muted">
			<UiClickable class="rounded-lg bg-control px-4 py-3" disabled @click="clicks++">Недоступно</UiClickable>
			<UiClickable href="#palette" disabled @click="clicks++">Отключённая ссылка</UiClickable>
		</div>

		<p class="mt-5 border-t border-border pt-4 text-sm text-secondary">
			Нажатий · <output class="font-semibold text-primary">{{ clicks }}</output>
		</p>
	</article>
</template>

<script setup lang="ts">

const clicks = ref(0)

</script>
