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
		syncOrigin()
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
		overflow-y: auto;
		overscroll-behavior: contain;
		margin: 6px 0;
		padding: 8px;
		border: 1px solid var(--color-border);
		border-radius: min(var(--ui-radius-base), 20px);
		background: var(--color-raised);
		color: var(--color-body);
		box-shadow: 0 12px 32px #0006;
		font-size: 14px;
		line-height: 20px;

		@media (prefers-reduced-motion: no-preference) {
			--popover-open-duration: 240ms;
			--tilt: 7deg;

			transform-origin: top center;
			transform: perspective(800px) rotateX(var(--tilt)) scale(.975, .94);
			opacity: 0;
			transition:
				opacity 120ms ease-in,
				transform 120ms ease-in,
				display 120ms allow-discrete,
				overlay 120ms allow-discrete;

			&[data-above] {
				--tilt: -7deg;

				transform-origin: bottom center;
			}

			&[data-closing] {
				display: block;
				z-index: 10;
			}

			&:popover-open {
				transform: none;
				opacity: 1;
				transition: opacity 140ms ease-out, transform var(--popover-open-duration) cubic-bezier(.22, .9, .32, 1.36);

				@starting-style {
					transform: perspective(800px) rotateX(var(--tilt)) scale(.96, .9);
					opacity: 0;
				}
			}
		}
	}
}

</style>
