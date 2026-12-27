import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseDate, Time } from '@internationalized/date'
import { ref } from 'vue'
import { useDatePicker } from '../app/composables/ui/useDatePicker.ts'

test('date-only mode preserves ISO dates without a time or offset', () => {
	const model = ref(null)
	const picker = useDatePicker(model, () => false)

	picker.begin()
	assert.equal(picker.day.value, null)
	picker.day.value = parseDate('2024-02-29')
	picker.commit()
	assert.equal(model.value, '2024-02-29')
})

test('reopening discards edits, confirming a new day preserves hours and minutes', () => {
	const model = ref('2024-01-31T14:30:00')
	const picker = useDatePicker(model, () => true)

	picker.begin()
	picker.day.value = parseDate('2024-03-01')
	picker.shift(15)
	assert.equal(picker.clock.value.toString(), '14:45:00')
	assert.equal(model.value, '2024-01-31T14:30:00')

	picker.begin()
	assert.equal(picker.day.value.toString(), '2024-01-31')
	picker.day.value = parseDate('2024-02-29')
	picker.commit()
	assert.equal(model.value, '2024-02-29T14:30:00')
})

test('an empty deadline starts at local midnight and requires a complete time', () => {
	const model = ref(null)
	const picker = useDatePicker(model, () => true)

	picker.begin()
	assert.equal(picker.day.value, picker.currentDay.value)
	assert.equal(picker.clock.value.toString(), '00:00:00')
	picker.clock.value = null
	picker.commit()
	assert.equal(model.value, null)

	picker.clock.value = new Time(19, 5)
	picker.commit()
	assert.equal(model.value, picker.currentDay.value.toString() + 'T19:05:00')
})

test('changing time mode preserves the model until confirmation', () => {
	const model = ref('2024-02-29T14:30:00')
	const time = ref(true)
	const picker = useDatePicker(model, () => time.value)

	assert.equal(picker.date.value.toString(), model.value)
	time.value = false
	assert.equal(picker.date.value.toString(), '2024-02-29')
	assert.equal(model.value, '2024-02-29T14:30:00')

	time.value = true
	picker.begin()
	assert.equal(picker.clock.value.toString(), '14:30:00')

	time.value = false
	picker.begin()
	picker.commit()
	assert.equal(model.value, '2024-02-29')

	time.value = true
	picker.begin()
	assert.equal(picker.clock.value.toString(), '00:00:00')
	picker.commit()
	assert.equal(model.value, '2024-02-29T00:00:00')
})
