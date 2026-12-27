<template>
	<span class="ui-skeleton motion-safe:animate-pulse" aria-hidden="true" />
</template>

<style>

@layer components {
	.ui-skeleton {
		display: block;
		height: 12px;
		border-radius: var(--ui-radius-sm);
		background: var(--color-control);
	}
}

</style>
