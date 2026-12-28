<template>
	<fieldset class="min-w-0">
		<legend class="mb-2 text-sm text-secondary">{{ label }}</legend>

		<div class="relative grid auto-cols-fr grid-flow-col gap-1 rounded-(--ui-radius-base) bg-input p-1">
			<UiGlass
				class="ui-segment-indicator pointer-events-none absolute inset-0 col-start-1 col-end-2 row-start-1 row-end-2 rounded-(--ui-radius-sm) bg-accent-soft"
				v-if="activeIndex >= 0"
				:style="{ '--index': activeIndex }"
				aria-hidden="true"
				@transitionstart.self="stretch"
			/>

			<label class="relative min-w-0" v-for="item in items" :key="item.value">
				<input
					class="sr-only"
					type="radio"
					:name
					:value="item.value"
					:checked="model === item.value"
					:disabled="item.disabled"
					@change="model = item.value"
				/>

				<span class="ui-segment">{{ item.label }}</span>
			</label>
		</div>
	</fieldset>
</template>

<script setup lang="ts" generic="T extends string | number">

const props = defineProps<{
	label: string
	name: string
	items: readonly { label: string; value: T; disabled?: boolean }[]
}>()

const model = defineModel<T>({ required: true })

const activeIndex = computed(() => props.items.findIndex(item => item.value === model.value))

function stretch(event: TransitionEvent) {
	if (event.propertyName !== 'translate' || !(event.currentTarget instanceof HTMLElement)) return

	event.currentTarget.animate([
		{ scale: '1.16 .92', offset: .2, easing: 'ease-in-out' },
		{ scale: '.93 1.06', offset: .56, easing: 'ease-in-out' },
		{ scale: '1.025 .98', offset: .78, easing: 'ease-in-out' },
		{ scale: '1 1' }
	], { duration: 340 })
}

</script>

<style>

@layer components {
	.ui-segment-indicator {
		--direction: 1;
		translate: calc(var(--direction) * var(--index) * (100% + var(--spacing)));

		[dir="rtl"] & {
			--direction: -1;
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: translate 200ms ease;
		}
	}

	.ui-segment {
		display: grid;
		place-items: center;
		height: 100%;
		min-height: 32px;
		padding: 6px 8px;
		border-radius: var(--ui-radius-sm);
		color: var(--color-secondary);
		font-size: 12px;
		line-height: 16px;
		text-align: center;
		overflow-wrap: anywhere;
		cursor: pointer;

		input:checked + & {
			color: var(--color-link);

			@media (forced-colors: active) {
				border: 2px solid Highlight;
			}
		}

		input:focus-visible + & {
			outline: 2px solid var(--color-accent);
		}

		input:disabled + & {
			opacity: .45;
			cursor: not-allowed;
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: color 150ms ease;
		}
	}
}

</style>
