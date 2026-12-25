<template>
	<div class="time-duration" role="group" aria-label="Длительность">
		<input
			aria-label="Часы"
			inputmode="numeric"
			placeholder="00"
			maxlength="2"
			:data-testid="(prefix ?? '') + 'hours'"
			:value="hours"
			@input="update($event, true)"
		/>
		:
		<input
			aria-label="Минуты"
			ref="minuteField"
			inputmode="numeric"
			placeholder="00"
			maxlength="2"
			:data-testid="(prefix ?? '') + 'minutes'"
			:value="minutes"
			:aria-invalid="Number(minutes) > 59"
			@input="update($event, false)"
		/>
	</div>
</template>

<script setup lang="ts">

defineProps<{ prefix?: string }>()

const value = defineModel<number | null>({ required: true })

const hours = ref('')
const minutes = ref('')
const minuteField = ref<HTMLInputElement>()

watch(
	value,
	(v) => {
		if (v === duration(hours.value, minutes.value)) return

		hours.value = v == null ? '' : String(Math.floor(v / 60)).padStart(2, '0')
		minutes.value = v == null ? '' : String(v % 60).padStart(2, '0')
	},
	{ immediate: true }
)

function update(event: Event, isHours: boolean) {
	const input = event.target as HTMLInputElement

	input.value = input.value.replace(/\D/g, '').slice(0, 2)

	if (isHours) {
		hours.value = input.value

		if (input.value.length === 2) minuteField.value?.select()
	} else minutes.value = input.value

	value.value = duration(hours.value, minutes.value)
}

</script>
