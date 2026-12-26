<template>
	<div class="ui-input" :class="props.class">
		<label v-if="label" :for="fieldId">{{ label }}</label>

		<UiGlass class="ui-input__box" :glare-angle="7">
			<div class="ui-input__before" ref="before">
				<slot name="before" />
			</div>

			<textarea
				v-if="multiline"
				v-bind="{ ...$attrs, ...fieldAttrs }"
				v-model="model"
				ref="control"
				:style="{ minHeight: cssSize(minHeight), maxHeight: cssSize(maxHeight) }"
			/>

			<input v-else v-bind="{ ...$attrs, ...fieldAttrs }" v-model="model" ref="control" />

			<div class="ui-input__after" ref="after">
				<slot name="after">
					<Icon class="text-danger" v-if="error" name="heroicons:exclamation-circle" size="18" aria-hidden="true" />
				</slot>
			</div>
		</UiGlass>

		<UiHeightAnimation>
			<UiReveal>
				<p class="mt-1.5 text-xs leading-4 text-danger" v-if="error" :id="errorId" role="alert">{{ error }}</p>
			</UiReveal>
		</UiHeightAnimation>
	</div>
</template>

<script setup lang="ts">

import type { ClassValue, InputHTMLAttributes } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	class?: ClassValue
	id?: string
	label?: string
	error?: string
	multiline?: boolean
	minHeight?: number | string
	maxHeight?: number | string
	ariaInvalid?: InputHTMLAttributes['aria-invalid']
	ariaDescribedby?: string
}>()

const model = defineModel<string | number | null>()

const control = useTemplateRef<HTMLInputElement | HTMLTextAreaElement>('control')
const before = useTemplateRef('before')
const after = useTemplateRef('after')
const uid = useId()

function cssSize(value?: number | string) {
	return typeof value === 'number' ? value + 'px' : value
}

function growTextarea() {
	const field = control.value

	if (!(field instanceof HTMLTextAreaElement) || field.scrollHeight <= field.clientHeight) return

	field.style.height = field.scrollHeight + 'px'
}

watch(model, growTextarea, { flush: 'post' })

watch(control, (field, _, onCleanup) => {
	if (!(field instanceof HTMLTextAreaElement)) return

	growTextarea()

	if (typeof ResizeObserver === 'undefined') return

	// Recheck wrapping after the available text width changes.
	let frame = 0

	const resize = new ResizeObserver(() => {
		cancelAnimationFrame(frame)
		frame = requestAnimationFrame(growTextarea)
	})

	resize.observe(field)

	onCleanup(() => {
		resize.disconnect()
		cancelAnimationFrame(frame)
	})
})

let observer: ResizeObserver | undefined

onMounted(() => {
	if (!before.value || !after.value || typeof ResizeObserver === 'undefined') return

	observer = new ResizeObserver(entries => {
		for (const { target, contentRect } of entries) {
			const side = target === before.value ? 'before' : 'after'

			target.parentElement?.style.setProperty('--ui-input-' + side, contentRect.width + 'px')
		}
	})

	observer.observe(before.value)
	observer.observe(after.value)
})

onBeforeUnmount(() => observer?.disconnect())

const fieldId = computed(() => props.id ?? uid)
const errorId = computed(() => fieldId.value + '-error')

const fieldAttrs = computed(() => ({
	id: fieldId.value,
	'aria-invalid': props.error ? 'true' as const : props.ariaInvalid,
	'aria-describedby': [props.ariaDescribedby, props.error && errorId.value].filter(Boolean).join(' ') || undefined
}))

defineExpose({ focus: () => control.value?.focus() })

</script>

<style>

@layer components {
	.ui-input {
		min-width: 0;
		text-align: left;
	}

	.ui-input > label {
		display: block;
		margin-bottom: 6px;
		font-size: 13px;
		font-weight: 500;
		line-height: 18px;
	}

	.ui-input__box {
		--ui-input-focus-color: var(--color-accent);
		--ui-input-focus-ring: var(--color-accent-soft);

		display: grid;
		align-items: center;
		border-radius: var(--ui-radius-base);
		background-color: var(--color-input);
		box-shadow: inset 0 0 0 1px var(--color-border);
		color: var(--color-secondary);
		font-size: 14px;
		line-height: 20px;

		& > * {
			grid-area: 1 / 1;
		}

		& > :is(.ui-input__before, .ui-input__after) {
			display: flex;
			z-index: 1;
			align-items: center;
			gap: 8px;
			pointer-events: none;

			& :is(button, a) {
				pointer-events: auto;
			}
		}

		& > .ui-input__before {
			justify-self: start;
			margin-inline-start: 14px;
		}

		& > .ui-input__after {
			justify-self: end;
			margin-inline-end: 14px;
		}

		& .iconify {
			pointer-events: none;
		}

		& > :is(input, textarea) {
			width: 100%;
			min-width: 0;
			padding: 10px 14px;
			color: var(--color-primary);
			outline: none;
		}

		&:has(> .ui-input__before:not(:empty)) > :is(input, textarea) {
			padding-inline-start: calc(22px + var(--ui-input-before, 18px));
		}

		&:has(> .ui-input__after:not(:empty)) > :is(input, textarea) {
			padding-inline-end: calc(22px + var(--ui-input-after, 24px));
		}

		& > :is(input, textarea)::placeholder {
			color: var(--color-muted);
		}

		& > input[type="number"] {
			appearance: textfield;

			&::-webkit-inner-spin-button,
			&::-webkit-outer-spin-button {
				-webkit-appearance: none;
				margin: 0;
			}
		}

		&:has(> textarea) {
			align-items: flex-start;
			border-radius: min(var(--ui-radius-base), 20px);

			& > :is(.ui-input__before, .ui-input__after) {
				margin-top: 10px;
			}
		}

		& > textarea {
			min-height: 100px;
		}

		&:has(> [aria-invalid="true"]) {
			--ui-input-focus-color: var(--color-danger);
			--ui-input-focus-ring: color-mix(in srgb, var(--color-danger) 50%, var(--color-panel));
			--ui-glass-glare-color: var(--color-danger);

			box-shadow: inset 0 0 0 1px var(--color-danger);
		}

		&:focus-within {
			box-shadow: inset 0 0 0 1px var(--ui-input-focus-color), 0 0 0 3px var(--ui-input-focus-ring);

			@media (forced-colors: active) {
				outline: 2px solid Highlight;
				outline-offset: 2px;
			}
		}

		&:has(> :is(input, textarea):disabled) {
			opacity: 0.45;
			cursor: not-allowed;

			& > :disabled {
				cursor: inherit;
			}
		}

		@media (prefers-reduced-motion: no-preference) {
			transition: box-shadow 150ms ease;
		}
	}
}

</style>
