<template>
	<main class="auth flex min-h-dvh flex-col items-center justify-center p-4 text-primary sm:px-6 xs:px-4">
		<div
			class="w-full max-w-md rounded-[20px] bg-panel/60 px-9 inset-ring inset-ring-white/11 sm:bg-transparent sm:p-0 sm:inset-ring-transparent compact-landscape:max-w-3xl compact-landscape:bg-transparent compact-landscape:p-0 compact-landscape:inset-ring-transparent"
			v-bind="$attrs"
		>
			<slot />
		</div>

		<slot name="footer" />
	</main>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })
useHead({ htmlAttrs: { lang: 'ru' } })

</script>

<style scoped>

.auth {
	background: #0c0d12 url('~/assets/images/login-background.svg') center / cover no-repeat;
}

</style>
