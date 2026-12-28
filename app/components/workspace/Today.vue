<template>
	<div class="flex min-h-[42px] items-center gap-2 rounded-(--ui-radius-base) bg-[#25232e] px-4 text-sm text-body inset-ring inset-ring-accent/15 lg:mt-[13px] lg:min-h-[46px] lg:w-full" aria-live="polite">
		<Icon class="shrink-0 text-accent" name="heroicons:clock" size="20" aria-hidden="true" />
		Сегодня
		<UiSkeleton class="w-12" v-if="status === 'pending'" />

		<UiClickable class="flex min-h-9 items-center gap-1 text-warning" v-else-if="error" aria-label="Повторить загрузку времени" @click="refresh()">
			Время недоступно
			<Icon name="heroicons:arrow-path" size="16" aria-hidden="true" />
		</UiClickable>

		<strong class="text-[15px] font-semibold whitespace-nowrap text-primary tabular-nums" v-else-if="data">{{ duration }}</strong>
	</div>
</template>

<script setup lang="ts">

const props = defineProps<{ date: string }>()

const { data, status, error, refresh } = useFetch('/api/time-entries', {
	key: 'my-time-today',
	query: computed(() => ({ date: props.date })),
	server: false,
	retry: 0
})

const duration = computed(() => {
	const minutes = data.value?.minutes ?? 0

	return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0')
})

</script>
