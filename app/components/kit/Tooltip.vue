<template>
	<article class="col-span-full scroll-mt-6 rounded-xl border border-border bg-panel p-5" id="tooltip">
		<h3 class="mb-5 flex items-center justify-between gap-2 font-semibold">
			Подсказки
			<code class="text-xs font-normal text-muted">UiTooltip</code>
		</h3>

		<div class="flex flex-wrap items-center justify-center gap-3 py-8">
			<UiTooltip side="left" text="Подсказка слева">
				<UiButton variant="secondary">Слева</UiButton>
			</UiTooltip>

			<UiTooltip text="Подсказка сверху">
				<UiButton variant="secondary">Сверху</UiButton>
			</UiTooltip>

			<UiTooltip :text="favorite ? 'Убрать из избранного' : 'Добавить в избранное для быстрого доступа'">
				<UiButton
					icon="star"
					:variant="favorite ? 'accent' : 'secondary'"
					aria-label="Избранное"
					:aria-pressed="favorite"
					@click="favorite = !favorite"
				/>
			</UiTooltip>

			<UiTooltip side="bottom" text="Подсказка снизу">
				<UiButton variant="secondary">Снизу</UiButton>
			</UiTooltip>

			<UiTooltip side="right" text="Подсказка справа">
				<UiButton variant="secondary">Справа</UiButton>
			</UiTooltip>
		</div>

		<p class="mt-4 text-center text-xs leading-5 text-muted">Наведите курсор или перейдите к кнопке клавишей Tab. Esc закроет подсказку.</p>
	</article>
</template>

<script setup lang="ts">

const favorite = ref(false)

</script>
