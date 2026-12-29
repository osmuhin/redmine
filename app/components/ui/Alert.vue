<template>
	<UiHeightAnimation>
		<UiReveal>
			<div class="ui-alert" v-if="show" v-bind="$attrs" :class="variants[type].color">
				<Icon class="shrink-0" :name="variants[type].icon" size="20" aria-hidden="true" />

				<div class="min-w-0 flex-1">
					<div :role="type === 'error' || type === 'warning' ? 'alert' : 'status'">
						<slot />
					</div>

					<div class="mt-3 flex flex-wrap gap-2" v-if="$slots.actions">
						<slot name="actions" />
					</div>
				</div>
			</div>
		</UiReveal>
	</UiHeightAnimation>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })

const variants = {
	info: { color: 'text-info', icon: 'heroicons:information-circle-solid' },
	success: { color: 'text-success', icon: 'heroicons:check-circle-solid' },
	warning: { color: 'text-warning', icon: 'heroicons:exclamation-triangle-solid' },
	error: { color: 'text-danger', icon: 'heroicons:exclamation-circle-solid' }
}

withDefaults(defineProps<{
	type?: keyof typeof variants
	show?: boolean
}>(), {
	type: 'info',
	show: true
})

</script>

<style>

@layer components {
	.ui-alert {
		--reveal-scale: .9;

		display: flex;
		align-items: flex-start;
		gap: 8px;
		padding: 14px 18px;
		border-radius: min(var(--ui-radius-sm), 16px);
		background-color: color-mix(in oklab, currentColor 15%, transparent);
		font-size: 14px;
		line-height: 20px;
		overflow-wrap: anywhere;
	}
}

</style>
