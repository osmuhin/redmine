import { computed, useId, type AriaAttributes, type ClassValue, type ExtractPublicPropTypes, type PropType } from 'vue'

export const fieldProps = {
	class: [String, Array, Object, Boolean] as PropType<ClassValue>,
	id: String,
	error: String,
	ariaInvalid: { type: [String, Boolean] as PropType<AriaAttributes['aria-invalid']>, default: undefined },
	ariaDescribedby: String
}

export type FieldProps = ExtractPublicPropTypes<typeof fieldProps>

/** Добавляем сообщение об ошибке к подсказкам поля, сохраняя их при исправлении. */
export function useFieldAttrs(props: FieldProps) {
	const uid = useId()

	const fieldId = computed(() => props.id ?? uid)
	const errorId = computed(() => fieldId.value + '-error')

	const fieldAttrs = computed(() => ({
		id: fieldId.value,
		'aria-invalid': props.error ? 'true' as const : props.ariaInvalid,
		'aria-describedby': [props.ariaDescribedby, props.error && errorId.value].filter(Boolean).join(' ') || undefined
	}))

	return { fieldAttrs, errorId }
}
