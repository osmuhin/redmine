<template>
	<div class="ui-popover" ref="element" popover="auto" :inert="!open" @beforetoggle="onToggle">
		<slot />
	</div>
</template>

<script setup lang="ts">

const emit = defineEmits<{ 'update:open': [shown: boolean] }>()

const element = useTemplateRef('element')
const open = ref(false)

defineExpose({ element })

// CSS выбирает сторону раскрытия. Измеряем её только для направления анимации.
function syncOrigin() {
	const menu = element.value
	const anchor = menu?.closest('.ui-popover-anchor')

	if (menu && anchor) menu.toggleAttribute('data-above', menu.getBoundingClientRect().top < anchor.getBoundingClientRect().top)
}

function onToggle(event: ToggleEvent) {
	open.value = event.newState === 'open'

	// При закрытии панель ещё видна, при открытии измеряем её после рендера.
	if (open.value) {
		element.value?.removeAttribute('data-closing')
	} else {
		syncOrigin()

		// Без overlay сохраняем display до того, как браузер скроет поповер.
		if (!CSS.supports('overlay: auto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
			element.value?.setAttribute('data-closing', '')
		}
	}

	emit('update:open', open.value)
}

watch(open, (shown, _, cleanup) => {
	const menu = element.value

	if (!menu) return

	if (shown) {
		const frame = requestAnimationFrame(syncOrigin)

		cleanup(() => cancelAnimationFrame(frame))
	} else if (menu.hasAttribute('data-closing')) {
		// При быстром повторном открытии старый переход может завершиться уже во время нового закрытия.
		let cancelled = false

		cleanup(() => {
			cancelled = true
		})

		const transitions = menu.getAnimations().map(animation => animation.finished)

		Promise.allSettled(transitions).then(() => {
			if (!cancelled) menu.removeAttribute('data-closing')
		})
	}
}, { flush: 'post' })

</script>

<style>

@layer components {
	.ui-popover-anchor {
		anchor-scope: --ui-popover;
		anchor-name: --ui-popover;
	}

	.ui-popover {
		position: fixed;
		inset: auto;
		position-anchor: --ui-popover;
		position-area: bottom center;
		position-try-fallbacks: flip-block;
		position-try-order: most-height;
		width: anchor-size(width);
		max-width: calc(100vw - 16px);
		max-height: min(320px, 100% - 14px);
		margin: 6px 0;
		padding: 8px;
		font-size: 14px;
		line-height: 20px;

		@media (prefers-reduced-motion: no-preference) {
			transform: var(--popover-to);
			opacity: 0;
			transition:
				opacity var(--popover-close-duration) ease-in,
				transform var(--popover-close-duration) ease-in,
				display var(--popover-close-duration) allow-discrete,
				overlay var(--popover-close-duration) allow-discrete;

			&[data-closing] {
				display: block;
				z-index: 10;
			}

			&:popover-open {
				transform: none;
				opacity: 1;
				transition: opacity var(--popover-fade), transform var(--popover-open);

				@starting-style {
					transform: var(--popover-from);
					opacity: 0;
				}
			}
		}
	}
}

</style>
