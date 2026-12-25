<template>
	<DevOnly>
		<DevScreenSize />
	</DevOnly>

	<NuxtPage />
</template>

<script setup lang="ts">

import interLatinUrl from '~/assets/fonts/inter-latin-normal.woff2?url'

useHead({ htmlAttrs: { lang: 'ru', 'data-theme': 'dark', 'data-rounded': 'false', 'data-glare': 'true' } })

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
