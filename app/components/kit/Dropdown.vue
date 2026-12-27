<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="dropdown">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Меню действий
			<code class="text-xs font-normal text-muted">UiDropdown</code>
		</h3>

		<div class="flex items-center justify-between gap-3">
			<UiDropdown :items @select="last = $event.label">
				<UiButton variant="secondary">
					Действия
					<Icon name="heroicons:chevron-down" size="16" aria-hidden="true" />
				</UiButton>
			</UiDropdown>

			<UiDropdown :items align="end" @select="last = $event.label">
				<UiButton variant="secondary" icon="ellipsis-horizontal" aria-label="Ещё действия" />
			</UiDropdown>
		</div>

		<p class="mt-4 text-sm text-muted">Последний выбор · <output class="text-secondary">{{ last }}</output></p>
	</article>
</template>

<script setup lang="ts">

const last = ref('—')

const items = [
	{ id: 'edit', label: 'Редактировать', icon: 'pencil-square' },
	{ id: 'copy', label: 'Создать копию', icon: 'document-duplicate' },
	{ id: 'share', label: 'Поделиться', icon: 'share', disabled: true },
	{ id: 'archive', label: 'В архив', icon: 'archive-box', separator: true },
	{ id: 'delete', label: 'Удалить', icon: 'trash', danger: true }
]

</script>
