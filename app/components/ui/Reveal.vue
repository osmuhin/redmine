<template>
	<Transition name="ui-reveal">
		<slot />
	</Transition>
</template>

<style>

@layer components {
	@media (prefers-reduced-motion: no-preference) {
		.ui-reveal-enter-active,
		.ui-reveal-leave-active {
			transition-property: opacity, scale;
			transition-duration: var(--height-duration, 250ms);
		}

		.ui-reveal-enter-active {
			transition-delay: calc(.5 * var(--height-duration, 0ms));
			transition-duration: min(200ms, var(--height-duration, 250ms));
		}

		.ui-reveal-enter-from,
		.ui-reveal-leave-to {
			opacity: 0;
			scale: var(--reveal-scale, none);
		}
	}
}

</style>
