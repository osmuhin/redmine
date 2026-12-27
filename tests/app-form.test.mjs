import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { toTypedSchema } from '@vee-validate/yup'
import { h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { number, object, string } from 'yup'
import { useAppForm } from '../app/composables/useAppForm.ts'

async function createForm() {
	let form

	await renderToString(h({
		setup() {
			form = useAppForm({
				initialValues: { subject: '', assignee: null },
				validationSchema: toTypedSchema(object({
					subject: string().trim().required('Required').min(3, 'Too short'),
					assignee: number().required('Choose a person')
				}))
			})

			return () => null
		}
	}))

	return form
}

test('fields show the first error on submit, update on edits and return to quiet mode on reset', async t => {
	const form = await createForm()
	const [subject, subjectProps] = form.defineField('subject')
	const [assignee, assigneeProps] = form.defineField('assignee')
	const submit = form.handleSubmit(values => values)

	subject.value = 'x'
	subjectProps.value.onInput()
	subjectProps.value.onChange()
	subjectProps.value.onBlur()
	await wait(30)
	assert.equal(subjectProps.value.error, undefined)

	assert.equal(await submit(), undefined)
	assert.equal(subjectProps.value.error, 'Too short')
	assert.equal(assigneeProps.value.error, 'Choose a person')

	subject.value = '   '
	await t.waitFor(() => subjectProps.value.error === 'Required')

	subject.value = '  Project  '
	assignee.value = 0
	await t.waitFor(() => !subjectProps.value.error && !assigneeProps.value.error)
	assert.deepEqual(await submit(), { subject: 'Project', assignee: 0 })

	form.handleReset()
	assert.equal(subject.value, '')
	assert.equal(assignee.value, null)
	subject.value = 'x'
	await wait(30)
	assert.equal(subjectProps.value.error, undefined)
})

test('field bindings expose errors set by the submit handler', async () => {
	const form = await createForm()
	const [subject, props] = form.defineField('subject')
	const [assignee] = form.defineField('assignee')

	subject.value = 'Project'
	assignee.value = 1

	const submit = form.handleSubmit((_, { setErrors }) => {
		setErrors({ subject: 'Already exists' })
	})

	await submit()
	assert.equal(props.value.error, 'Already exists')
	form.resetForm()
	assert.equal(props.value.error, undefined)
})
