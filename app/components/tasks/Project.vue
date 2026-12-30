<template>
	<section aria-labelledby="project-title">
		<div class="flex items-center justify-between gap-3">
			<h2 class="flex min-w-0 items-center gap-3 text-xl leading-7 font-semibold sm:flex-col sm:items-start sm:gap-1 sm:text-lg" id="project-title">
				<span class="shrink-0">О проекте</span>
				<span class="min-w-0 border-l border-border-strong pl-3 text-base leading-5 sm:border-0 sm:pl-0 sm:text-sm">{{ project }}</span>
			</h2>

			<UiButton
				class="shrink-0 sm:min-h-11"
				variant="secondary"
				size="sm"
				:icon="expanded ? 'chevron-up' : 'chevron-down'"
				:aria-expanded="expanded"
				aria-controls="project-content"
				@click="toggle"
			>
				{{ expanded ? 'Свернуть' : 'Развернуть' }}
			</UiButton>
		</div>

		<UiHeightAnimation id="project-content" :inert="!expanded">
			<UiReveal>
				<div class="mt-4 border-t border-border pt-4" v-if="expanded">
					<slot />
				</div>
			</UiReveal>
		</UiHeightAnimation>
	</section>
</template>

<script setup lang="ts">

const props = defineProps<{ project: string; userId?: number }>()

const storageKey = 'redmine:project-collapsed:' + (props.userId ?? 'guest')
const expanded = ref(true)

if (import.meta.client) {
	try {
		expanded.value = localStorage.getItem(storageKey) !== 'true'
	} catch {
		// При запрете хранилища оставляем описание открытым.
	}
}

function toggle() {
	expanded.value = !expanded.value

	try {
		localStorage.setItem(storageKey, String(!expanded.value))
	} catch {
		// Сворачивание работает и без сохранения между страницами.
	}
}

</script>
