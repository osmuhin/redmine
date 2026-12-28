<template>
	<div class="tasks min-h-dvh bg-canvas text-primary">
		<div class="mx-auto max-w-[1440px] p-6 lg:p-4 lg:pb-8">
			<NuxtPage />
		</div>
	</div>
</template>

<script setup lang="ts">

useHead({ htmlAttrs: { lang: 'ru' } })

</script>

<style scoped>

.tasks {
	background-image: linear-gradient(transparent 88%, var(--color-canvas)), url('~/assets/images/login-background.svg');
	background-position: center top;
	background-size: 100% max(69.45vw, 1000px), max(100%, 1440px) auto;
	background-repeat: no-repeat;

	@media (width <= 64rem) {
		background-image: linear-gradient(transparent, color-mix(in srgb, var(--color-canvas) 79%, transparent) 1100px), url('~/assets/images/login-background.svg');
		background-size: 100% 100%, 1440px auto;
		background-position: center, center -50px;
		background-repeat: no-repeat, repeat-y;
	}
}

</style>
