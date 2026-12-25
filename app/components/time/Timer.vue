<template>
	<div class="time-timer ui-glass" :data-state="state">
		<span role="timer">{{ clock }}</span>

		<UiButton
			v-if="state === 'Running'"
			data-testid="pause"
			icon="pause-solid"
			variant="text"
			aria-label="Приостановить"
			@click="$emit('pause')"
		/>

		<UiButton
			v-else
			data-testid="start"
			icon="play-solid"
			variant="text"
			:aria-label="state === 'Paused' ? 'Продолжить' : 'Запустить'"
			@click="$emit('start')"
		/>

		<UiButton
			data-testid="stop"
			icon="stop-solid"
			variant="text"
			aria-label="Остановить"
			:disabled="state === 'Idle'"
			@click="$emit('stop')"
		/>
	</div>
</template>

<script setup lang="ts">

import type { TimerState } from '~/types/time'

const props = defineProps<{ state: TimerState; seconds: number }>()

defineEmits<{ start: []; pause: []; stop: [] }>()

const clock = computed(() =>
	[Math.floor(props.seconds / 3600), Math.floor(props.seconds / 60) % 60, props.seconds % 60]
		.map((n) => String(n).padStart(2, '0'))
		.join(':')
)

</script>
