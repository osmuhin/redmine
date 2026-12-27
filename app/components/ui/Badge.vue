<template>
	<UiGlass class="ui-badge" tag="span"><slot /></UiGlass>
</template>

<style>

@layer components {
	.ui-badge {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		min-height: 28px;
		padding: 5px 11px;
		border-radius: var(--ui-radius-sm);
		background: color-mix(in srgb, currentColor 10%, transparent);
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
		white-space: nowrap;
	}
}

</style>
