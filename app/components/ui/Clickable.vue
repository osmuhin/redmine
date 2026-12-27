<template>
	<component
		class="ui-clickable"
		:is="component"
		:style="{ '--press-scale': intensity, '--release-duration': Math.max(0, duration) + 'ms' }"
		:class="{ 'select-auto': userSelect }"
		:to="disabled ? undefined : to"
		:href="disabled || to != null ? undefined : href"
		:type="isLink ? undefined : type"
		:disabled="!isLink && disabled"
		:role="isLink && disabled ? 'link' : undefined"
		:aria-disabled="isLink && disabled ? 'true' : undefined"
		@click="activate"
	>
		<slot />
	</component>
</template>

<script setup lang="ts">

import type { NuxtLinkProps } from '#app'
import { NuxtLink } from '#components'

export interface UiClickableProps {
	to?: NuxtLinkProps['to']
	href?: string
	type?: 'button' | 'submit' | 'reset'
	disabled?: boolean
	intensity?: number
	duration?: number
	userSelect?: boolean
}

const props = withDefaults(defineProps<UiClickableProps>(), {
	type: 'button',
	intensity: 0.95,
	duration: 200
})

const emit = defineEmits<{ click: [MouseEvent] }>()

const isLink = computed(() => props.to != null || props.href != null)

const component = computed(() => {
	if (!isLink.value) return 'button'

	return props.to != null && !props.disabled ? NuxtLink : 'a'
})

function activate(event: MouseEvent) {
	if (props.disabled) {
		event.preventDefault()
		event.stopPropagation()

		return
	}

	emit('click', event)
}

</script>

<style>

@layer components {
	.ui-clickable {
		display: inline-block;
		cursor: pointer;
		user-select: none;
	}

	.ui-clickable:is(:disabled, [aria-disabled="true"]) {
		cursor: not-allowed;
	}

	.ui-clickable:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 3px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-clickable:not(:disabled, [aria-disabled="true"]) {
			transition: scale var(--release-duration) ease;
		}

		.ui-clickable:not(:disabled, [aria-disabled="true"]):active {
			scale: var(--press-scale);
			transition-duration: 0s;

			/* Сохраняем область клика у краёв, пока элемент сжат. */
			&::before {
				content: "";
				position: absolute;
				inset: 0;
				border-radius: inherit;
				scale: calc(1 / var(--press-scale));
			}
		}
	}
}

</style>
