import { useForm, type FormOptions, type GenericObject, type Path, type TypedSchema } from 'vee-validate'

/** До первой отправки не показываем ошибки при вводе. Сброс формы обнуляет submitCount. */
export function useAppForm<TInput extends GenericObject, TOutput extends GenericObject = TInput>(
	options: FormOptions<TInput, TOutput, TypedSchema<TInput, TOutput>>
) {
	const form = useForm<TInput, TOutput>(options)

	function defineField<TPath extends Path<TInput>>(path: TPath) {
		return form.defineField(path, state => ({
			validateOnBlur: false,
			validateOnChange: false,
			validateOnInput: false,
			validateOnModelUpdate: form.submitCount.value > 0,
			props: { error: state.errors[0] }
		}))
	}

	return { ...form, defineField }
}
