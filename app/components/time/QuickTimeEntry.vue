<template>
	<div class="time-quick">
		<UiButton
			v-for="n in [15, 30, 60]"
			:key="n"
			variant="accent"
			:data-testid="'plus-' + n"
			@click="emit('add', n)"
		>
			+{{ n === 60 ? '1 ч' : n + ' мин' }}
		</UiButton>

		<form @submit.prevent="submit">
			<TimeDurationInput v-model="value" />

			<UiButton
				icon="plus"
				type="submit"
				:disabled="!value"
				aria-label="Добавить время"
				data-testid="quick-save"
			/>
		</form>
	</div>
</template>

<script setup lang="ts">

const emit = defineEmits<{ add: [number] }>()

const value = ref<number | null>(null)

function submit() {
	if (value.value) {
		emit('add', value.value)
		value.value = null
	}
}

</script>
