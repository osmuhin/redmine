<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="badges">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Бейджи
			<code class="text-xs font-normal text-muted">UiBadge</code>
		</h3>

		<div class="flex flex-wrap items-center gap-2">
			<UiBadge class="text-secondary">Метка</UiBadge>
			<UiBadge class="text-accent">Новинка</UiBadge>

			<UiBadge class="text-success">
				<span class="size-1.5 rounded-full bg-current" aria-hidden="true" />
				В сети
			</UiBadge>

			<UiBadge class="text-warning">
				<Icon name="heroicons:star" size="15" aria-hidden="true" />
				Избранное
			</UiBadge>

			<UiBadge class="text-info">
				<Icon name="heroicons:paper-clip" size="15" aria-hidden="true" />
				3 файла
			</UiBadge>

			<UiBadge class="text-danger">99+</UiBadge>
		</div>
	</article>
</template>
