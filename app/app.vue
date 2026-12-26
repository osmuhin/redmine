<template>
	<NuxtPage />
</template>

<script setup lang="ts">

import interLatinUrl from '~/assets/fonts/inter-latin-normal.woff2?url'

if (import.meta.server) {
	useHead({
		link: [
			{
				rel: 'preload',
				href: interLatinUrl,
				as: 'font',
				type: 'font/woff2',
				crossorigin: 'anonymous'
			}
		]
	})
}

</script>
