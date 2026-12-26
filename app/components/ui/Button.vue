<template>
	<UiGlass
		class="ui-button"
		:tag="UiClickable"
		:disabled="disabled || loading"
		:aria-busy="loading || undefined"
		:data-variant="variant"
		:data-size="size"
		:class="{ 'is-outline': outline, 'is-icon': icon && !$slots.default }"
	>
		<span class="inline-flex min-w-0 items-center gap-2" :class="{ 'opacity-0': loading }">
			<Icon class="shrink-0" v-if="icon" :name="icon.includes(':') ? icon : 'heroicons:' + icon" size="1.25em" aria-hidden="true" />
			<slot />
		</span>

		<span class="absolute size-[1.25em] rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" v-if="loading" aria-hidden="true" />
	</UiGlass>
</template>

<script setup lang="ts">

import UiClickable, { type UiClickableProps } from './Clickable.vue'

// Forward link and press options to UiClickable through Vue attribute fallthrough.
export interface UiButtonProps extends /* @vue-ignore */ UiClickableProps {
	disabled?: boolean
	variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'text'
	size?: 'sm' | 'base' | 'lg'
	icon?: string
	outline?: boolean
	loading?: boolean
}

withDefaults(defineProps<UiButtonProps>(), {
	variant: 'primary',
	size: 'base'
})

</script>

<style>

@layer components {
	.ui-button.ui-clickable {
		--button-height: 40px;
		--button-bg: var(--color-accent);
		--button-fg: var(--color-on-accent);

		display: inline-flex;
		align-items: center;
		justify-content: center;
		max-width: 100%;
		min-height: var(--button-height);
		padding: 6px 16px;
		border-radius: var(--ui-radius-base);
		font-size: 13px;
		font-weight: 600;
		line-height: 1.3;
		overflow-wrap: anywhere;
		color: var(--button-fg);
		background-color: var(--button-bg);

		&[data-size="sm"] {
			--button-height: 32px;

			padding-inline: 12px;
			border-radius: var(--ui-radius-sm);
			font-size: 12px;
		}

		&[data-size="lg"] {
			--button-height: 48px;

			padding-inline: 20px;
			border-radius: var(--ui-radius-lg);
			font-size: 14px;
		}

		&.is-icon {
			width: var(--button-height);
			padding: 0;
		}

		&[data-variant="secondary"] {
			--button-bg: var(--color-control);
			--button-fg: var(--color-primary);
		}

		&[data-variant="accent"] {
			--button-bg: var(--color-accent-soft);
			--button-fg: var(--color-link);
		}

		&[data-variant="danger"] {
			--button-bg: color-mix(in srgb, var(--color-danger) 16%, var(--color-panel));
			--button-fg: var(--color-danger);
		}

		&[data-variant="text"] {
			--button-bg: transparent;
			--button-fg: var(--color-link);
			--glare-intensity: 0;
		}

		&.is-outline {
			--button-bg: transparent;
			--glare-intensity: 0;

			box-shadow: inset 0 0 0 1px currentColor;
		}

		&.is-outline[data-variant="primary"] {
			--button-fg: var(--color-accent);
		}

		&:is(:disabled, [aria-disabled="true"]):not([aria-busy]) {
			opacity: 0.4;
		}

		&[aria-busy="true"] {
			cursor: progress;
		}

		@media (hover: hover) {
			&:hover:not(:disabled, [aria-disabled="true"]) {
				background-color: var(--button-hover);
			}
		}

		--button-hover: color-mix(in srgb, var(--button-bg), white 5%);
	}
}

</style>
