<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="spinner">
		<h3 class="mb-5 flex items-center justify-between font-semibold">
			Индикатор загрузки
			<code class="text-xs font-normal text-muted">UiSpinner</code>
		</h3>

		<div class="flex flex-wrap items-center justify-between gap-5">
			<div class="flex items-center gap-6">
				<UiSpinner class="size-4 text-secondary" />
				<UiSpinner class="text-accent" />
				<UiSpinner class="size-10 text-success" />
			</div>

			<div class="flex flex-wrap items-center gap-4">
				<UiSwitch v-model="loading">Загрузка</UiSwitch>
				<UiButton :loading icon="arrow-path" @click="loading = true">Обновить</UiButton>
			</div>
		</div>
	</article>
</template>

<script setup lang="ts">

const loading = ref(false)

</script>
