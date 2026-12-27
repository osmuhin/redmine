<template>
	<TooltipProvider :delay-duration="400" ignore-non-keyboard-focus>
		<ToastProvider label="Уведомление">
			<NuxtPage />
			<UiToast />
		</ToastProvider>
	</TooltipProvider>
</template>

<script setup lang="ts">

import { ToastProvider, TooltipProvider } from 'reka-ui'
import interLatinUrl from '~/assets/fonts/inter-latin-normal.woff2?url'

// Nuxt может встроить стили компонентов раньше основного CSS Tailwind.
useHead({
	style: [{ textContent: '@layer properties, theme, base, components, utilities;', tagPriority: 'critical' }]
})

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
