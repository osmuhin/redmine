<template>
	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="avatar">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Аватарки
			<code class="text-xs font-normal text-muted">UiAvatar</code>
		</h3>

		<div class="flex flex-wrap items-center gap-3">
			<UiAvatar class="size-7 bg-success text-[11px]" name="Ольга Морозова" />
			<UiAvatar name="Анна Волкова" />
			<UiAvatar class="size-10 bg-info text-sm" name="Максим" />
			<UiAvatar class="size-12 bg-warning text-base" name="Ирина Белова" />
		</div>
	</article>

	<article class="scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="skeleton">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Заглушка
			<code class="text-xs font-normal text-muted">UiSkeleton</code>
		</h3>

		<div class="flex items-center gap-3" :aria-busy="loading">
			<template v-if="loading">
				<UiSkeleton class="size-10 shrink-0 rounded-full" />

				<div class="flex-1 space-y-2">
					<UiSkeleton class="w-2/3" />
					<UiSkeleton class="w-1/2" />
				</div>
			</template>

			<template v-else>
				<UiAvatar class="size-10 bg-success text-sm" name="Ольга Морозова" aria-hidden="true" />

				<div class="text-sm leading-5">
					Ольга Морозова
					<p class="text-xs leading-5 text-muted">Менеджер продукта</p>
				</div>
			</template>
		</div>

		<UiSwitch class="mt-4" v-model="loading">Загрузка</UiSwitch>
	</article>
</template>

<script setup lang="ts">

const loading = ref(true)

</script>
