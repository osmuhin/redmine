<template>
	<!-- Reka снимает data-limited при закрытии. Сохраняем лимит до конца анимации. -->
	<ToastRoot
		class="ui-toast"
		v-for="(toast, index) in toasts"
		:key="toast.id"
		:class="{ hidden: index >= 3 }"
		:style="{ order: index }"
		:toast
		:as="UiGlass"
		tag="li"
		@animationend.self="onAnimationEnd"
	>
		<UiSpinner class="size-5" v-if="toast.status === 'loading'" aria-hidden="true" />
		<Icon class="shrink-0" v-else-if="toast.status === 'success'" name="heroicons:check-circle" size="20" aria-hidden="true" />
		<Icon class="shrink-0" v-else-if="toast.status === 'error'" name="heroicons:x-circle" size="20" aria-hidden="true" />
		<Icon class="shrink-0" v-else-if="toast.status === 'warning'" name="heroicons:exclamation-triangle" size="20" aria-hidden="true" />
		<Icon class="shrink-0" v-else name="heroicons:information-circle" size="20" aria-hidden="true" />

		<div class="min-w-0 flex-1 space-y-1 text-sm leading-5 wrap-anywhere text-primary">
			<ToastTitle class="font-semibold" />
			<ToastDescription class="text-body" />
			<ToastAction class="mt-2 cursor-pointer font-medium text-link hover:underline" />
		</div>

		<ToastClose as-child>
			<UiClickable class="-m-1 grid size-7 shrink-0 place-items-center rounded-full text-secondary hover:bg-control" aria-label="Закрыть уведомление">
				<Icon name="heroicons:x-mark" size="16" aria-hidden="true" />
			</UiClickable>
		</ToastClose>
	</ToastRoot>

	<ToastViewport class="ui-toast-viewport" label="Уведомления ({hotkey})" />
</template>

<script setup lang="ts">

import { ToastAction, ToastClose, ToastDescription, ToastRoot, ToastTitle, ToastViewport, useToastManager } from 'reka-ui'
import UiGlass from './Glass.vue'

const { toasts } = useToastManager()

// При переносе в диалог и обратно браузер заново запускает CSS-анимации.
function onAnimationEnd(event: AnimationEvent) {
	if (event.currentTarget instanceof HTMLElement) event.currentTarget.dataset.entered = ''
}

</script>

<style>

@layer components {
	.ui-toast-viewport {
		position: fixed;
		z-index: 60;
		right: 0;
		bottom: 0;
		display: flex;
		flex-direction: column-reverse;
		gap: 10px;
		width: min(392px, 100%);
		max-height: 100dvh;
		padding: 16px;
		overflow: hidden auto;
		overscroll-behavior: contain;
		list-style: none;
	}

	.ui-toast {
		display: flex;
		flex: none;
		align-items: flex-start;
		gap: 12px;
		padding: 16px;
		border-radius: min(var(--ui-radius-lg), 20px);
		background: linear-gradient(to right, color-mix(in srgb, currentColor 13%, transparent), transparent 85%), var(--color-card);
		color: var(--color-info);
		box-shadow: 0 8px 28px #0005;

		&[data-status="success"] {
			color: var(--color-success);
		}

		&[data-status="error"] {
			color: var(--color-danger);
		}

		&[data-status="warning"] {
			color: var(--color-warning);
		}

		&[data-status="loading"] {
			color: var(--color-accent);
		}

		/* Reka задаёт touch-action: none inline для свайпа вправо. */
		touch-action: pan-y pinch-zoom !important;

		&[data-swipe="move"] {
			translate: var(--reka-toast-swipe-move-x) 0;
		}

		@media (prefers-reduced-motion: no-preference) {
			&:not([data-entered]) {
				animation: ui-toast-in 220ms cubic-bezier(.22, 1, .36, 1);
			}

			&[data-swipe="cancel"] {
				transition: translate 150ms ease-out;
			}

			&[data-state="closed"] {
				animation: ui-toast-out 150ms ease-in forwards;
			}

			&[data-swipe="end"] {
				animation: ui-toast-swipe 150ms ease-out forwards;
			}
		}
	}

	@keyframes ui-toast-in {
		from {
			opacity: 0;
			transform: translateY(12px) scale(.97);
		}
	}

	@keyframes ui-toast-out {
		to {
			opacity: 0;
			transform: translateY(8px) scale(.97);
		}
	}

	@keyframes ui-toast-swipe {
		from {
			translate: var(--reka-toast-swipe-end-x) 0;
		}

		to {
			translate: calc(100% + 16px) 0;
		}
	}
}

</style>
