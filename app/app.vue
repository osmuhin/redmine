<template>
	<TooltipProvider :delay-duration="400" ignore-non-keyboard-focus>
		<ToastProvider label="Уведомление">
			<NuxtPage />

			<Teleport :to="activeModal ?? 'body'" :disabled="!activeModal">
				<UiToast />
			</Teleport>
		</ToastProvider>
	</TooltipProvider>
</template>

<script setup lang="ts">

import { ToastProvider, TooltipProvider } from 'reka-ui'
import interLatinUrl from '~/assets/fonts/inter-latin-normal.woff2?url'
import { provideModalStack } from '~/composables/ui/useModalStack'

const activeModal = provideModalStack()

watch(activeModal, () => {
	const focused = document.activeElement

	if (focused instanceof HTMLElement && focused.closest('.ui-toast-viewport')) focused.blur()
})

// Nuxt может встроить стили компонентов раньше основного CSS Tailwind.
useHead({
	style: [{ textContent: '@layer properties, theme, base, components, utilities;', tagPriority: 'critical' }]
})

if (import.meta.server) {
	const redmine = URL.parse(process.env.REDMINE_URL ?? '')

	if (redmine?.protocol === 'https:' || redmine?.protocol === 'http:') {
		useState('redmineBase', () => redmine.origin + redmine.pathname.replace(/\/+$/, ''))
	}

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
