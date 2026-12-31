<template>
	<UiBadge class="max-w-full text-xs leading-4 wrap-anywhere whitespace-normal saturate-65" :class="[taskStatusColor(status), backgrounds.get(status)]">{{ status }}</UiBadge>
</template>

<script setup lang="ts">

defineProps<{ status: string }>()

const backgrounds = new Map([
	['В работе', 'bg-emerald-500/15'],
	['Решена', 'bg-green-500/15'],
	['Новая', 'bg-sky-500/15'],
	['На проверке', 'bg-violet-500/18'],
	['К выкладке', 'bg-violet-500/18'],
	['Отложена', 'bg-amber-500/15']
])

</script>
