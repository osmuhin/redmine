<template>
	<div class="ui-input min-w-0" :class="props.class">
		<label class="ui-field-label" v-if="label" :for="fieldAttrs.id">{{ label }}</label>

		<UiGlass class="ui-field ui-input__box" :glare-angle="7">
			<div class="ui-input__before" v-if="$slots.before" ref="before">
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

			<div class="ui-input__after" v-if="$slots.after || error" ref="after">
				<slot name="after">
					<Icon class="text-danger" v-if="error" name="heroicons:exclamation-circle" size="18" aria-hidden="true" />
				</slot>
			</div>
		</UiGlass>

		<UiValidationError :id="errorId" :error />
	</div>
</template>

<script setup lang="ts">

import { fieldProps, useFieldAttrs } from '~/composables/ui/useFieldAttrs'

defineOptions({ inheritAttrs: false })

const props = defineProps({
	...fieldProps,
	label: String,
	multiline: Boolean,
	minHeight: [Number, String],
	maxHeight: [Number, String]
})

const model = defineModel<string | number | null>()

const control = useTemplateRef<HTMLInputElement | HTMLTextAreaElement>('control')
const before = useTemplateRef('before')
const after = useTemplateRef('after')
const { fieldAttrs, errorId } = useFieldAttrs(props)

function cssSize(value?: number | string) {
	return typeof value === 'number' ? value + 'px' : value
}

function growTextarea(field: HTMLTextAreaElement) {
	const height = field.scrollHeight

	if (height > field.clientHeight) field.style.height = height + 'px'
}

watch([control, before, after], ([field, start, end], _, onCleanup) => {
	if (!field) return

	const multiline = field instanceof HTMLTextAreaElement

	if (!multiline && !start && !end) return

	if (multiline) {
		const stop = watch(model, () => growTextarea(field), { immediate: true, flush: 'post' })

		onCleanup(stop)
	}

	if (typeof ResizeObserver === 'undefined') return

	let frame = 0

	const observer = new ResizeObserver(entries => {
		for (const { target, contentRect } of entries) {
			if (target === start) field.style.setProperty('--ui-input-before', contentRect.width + 'px')
			if (target === end) field.style.setProperty('--ui-input-after', contentRect.width + 'px')
		}

		// После изменения ширины поля или слотов текст может занять больше строк.
		if (multiline) {
			cancelAnimationFrame(frame)
			frame = requestAnimationFrame(() => growTextarea(field))
		}
	})

	if (start) observer.observe(start)
	if (end) observer.observe(end)
	if (multiline) observer.observe(field)

	onCleanup(() => {
		observer.disconnect()
		cancelAnimationFrame(frame)
	})
}, { flush: 'post' })

defineExpose({ focus: () => control.value?.focus() })

</script>

<style>

@layer components {
	.ui-input {
		text-align: left;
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

		& > :is(input, textarea) {
			min-width: 0;
			padding: 10px 14px;
			color: var(--color-primary);
			color-scheme: dark;

			/* Перекрываем фон автозаполнения и его предпросмотра, сохраняя рамку поля. */
			&:not([autocomplete="off"]) {
				box-shadow: inset 0 0 0 1000px var(--color-input);
				clip-path: inset(1px round calc(var(--ui-input-radius, var(--ui-radius-base)) - 1px));
			}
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
			--ui-input-radius: min(var(--ui-radius-base), 20px);

			align-items: flex-start;
			border-radius: var(--ui-input-radius);

			& > :is(.ui-input__before, .ui-input__after) {
				margin-top: 10px;
			}
		}

		& > textarea {
			min-height: 100px;
		}

		&:has(> :is(input, textarea):disabled) {
			cursor: not-allowed;
		}
	}
}

</style>
