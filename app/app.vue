<template>
	<TooltipProvider :delay-duration="400" ignore-non-keyboard-focus>
		<NuxtPage />
	</TooltipProvider>
</template>

<script setup lang="ts">

import { TooltipProvider } from 'reka-ui'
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
