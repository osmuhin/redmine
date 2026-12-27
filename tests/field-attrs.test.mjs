import assert from 'node:assert/strict'
import { test } from 'node:test'
import { h, reactive } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useFieldAttrs } from '../app/composables/ui/useFieldAttrs.ts'

test('field errors preserve existing descriptions and restore the caller’s invalid state', async () => {
	const props = reactive({ id: 'subject', ariaDescribedby: 'hint counter', ariaInvalid: 'spelling' })
	let field

	await renderToString(h({
		setup() {
			field = useFieldAttrs(props)

			return () => null
		}
	}))

	const { fieldAttrs, errorId } = field

	props.error = 'Укажите тему'
	assert.equal(errorId.value, 'subject-error')
	assert.equal(fieldAttrs.value['aria-invalid'], 'true')
	assert.equal(fieldAttrs.value['aria-describedby'], 'hint counter subject-error')

	props.id = 'title'
	assert.equal(errorId.value, 'title-error')
	assert.equal(fieldAttrs.value['aria-describedby'], 'hint counter title-error')

	props.error = undefined
	assert.equal(fieldAttrs.value['aria-invalid'], 'spelling')
	assert.equal(fieldAttrs.value['aria-describedby'], 'hint counter')
})
