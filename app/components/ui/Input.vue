<template>
	<div class="ui-input" :class="props.class">
		<label v-if="label" :for="fieldAttrs.id">{{ label }}</label>

		<UiGlass class="ui-field ui-input__box" :glare-angle="7">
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

		<UiValidationError :id="errorId" :error />
	</div>
</template>

<script setup lang="ts">

import type { AriaAttributes, ClassValue } from 'vue'
import { useFieldAttrs } from '~/composables/ui/useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
	class?: ClassValue
	id?: string
	label?: string
	multiline?: boolean
	minHeight?: number | string
	maxHeight?: number | string
	error?: string
	ariaInvalid?: AriaAttributes['aria-invalid']
	ariaDescribedby?: string
}>()

const model = defineModel<string | number | null>()

const control = useTemplateRef<HTMLInputElement | HTMLTextAreaElement>('control')
const before = useTemplateRef('before')
const after = useTemplateRef('after')
const { fieldAttrs, errorId } = useFieldAttrs(props)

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
		display: grid;
		align-items: center;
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

		&:has(> :is(input, textarea):disabled) {
			opacity: 0.45;
			cursor: not-allowed;

			& > :disabled {
				cursor: inherit;
			}
		}
	}
}

</style>
