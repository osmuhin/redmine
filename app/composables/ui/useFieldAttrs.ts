import { computed, useId, type AriaAttributes } from 'vue'

interface FieldProps {
	id?: string
	error?: string
	ariaInvalid?: AriaAttributes['aria-invalid']
	ariaDescribedby?: string
}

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
