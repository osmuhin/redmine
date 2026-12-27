<template>
	<div
		class="ui-progress"
		role="progressbar"
		:aria-label="label"
		:aria-valuenow="percent"
		:data-variant="variant"
		:style="{ '--ui-progress-value': percent, '--ui-progress-count': count }"
	>
		<svg v-if="variant === 'circular'" viewBox="0 0 100 100" aria-hidden="true">
			<circle cx="50" cy="50" r="38" stroke="var(--color-control)" />

			<g class="ui-progress__arc">
				<circle cx="50" cy="50" r="38" pathLength="100" stroke="currentColor" stroke-linecap="round" stroke-dasharray="100" />

				<g class="ui-progress__tip">
					<circle cx="88" cy="54" r="12" fill="black" opacity=".35" style="filter: blur(2px)" />
					<circle cx="88" cy="50" r="12" fill="currentColor" />
				</g>
			</g>
		</svg>

		<template v-else>
			<span v-for="index in count" :key="index" :style="{ '--ui-progress-index': index - 1 }" />
		</template>
	</div>
</template>

<script setup lang="ts">

const props = withDefaults(defineProps<{
	label: string
	value: number
	variant?: 'linear' | 'segmented' | 'circular'
}>(), { variant: 'linear' })

const percent = computed(() => Number.isFinite(props.value) ? Math.min(100, Math.max(0, props.value)) : 0)
const count = computed(() => props.variant === 'segmented' ? 5 : 1)

</script>

<style>

@property --ui-progress-value {
	syntax: "<number>";
	inherits: true;
	initial-value: 0;
}

@layer components {
	.ui-progress {
		display: flex;
		gap: 4px;
		height: 8px;
		color: var(--color-accent);

		@media (prefers-reduced-motion: no-preference) {
			transition: --ui-progress-value 300ms ease, color 200ms ease;
		}

		& > span {
			flex: 1;
			overflow: hidden;
			border-radius: var(--ui-radius-sm);
			background: var(--color-control);

			&::before {
				content: "";
				display: block;
				height: 100%;
				width: clamp(0%, var(--ui-progress-value) * var(--ui-progress-count) * 1% - var(--ui-progress-index) * 100%, 100%);
				background: currentColor;
			}
		}

		&[data-variant="circular"] {
			width: 44px;
			height: auto;
			aspect-ratio: 1;
		}

		& > svg {
			width: 100%;
			fill: none;
			stroke-width: 24;
			transform: rotate(-90deg);
		}

		@media (forced-colors: active) {
			forced-color-adjust: none;
			--color-control: GrayText;
			color: Highlight;
		}
	}

	.ui-progress__arc {
		/* При нулевом значении круглый конец штриха оставляет точку. */
		opacity: clamp(0, var(--ui-progress-value), 1);
		stroke-dashoffset: calc(100px - var(--ui-progress-value) * 1px);
	}

	.ui-progress__tip {
		transform-origin: center;
		transform: rotate(calc(var(--ui-progress-value) * 3.6deg));
		opacity: clamp(0, (var(--ui-progress-value) - 3) / 5, 1);
	}
}

</style>
