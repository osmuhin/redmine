<template>
	<UiBadge class="max-w-full text-xs leading-4 wrap-anywhere whitespace-normal saturate-65" :class="statusColors.get(status) ?? 'text-secondary'">{{ status }}</UiBadge>
</template>

<script setup lang="ts">

defineProps<{ status: string }>()

const statusColors = new Map([
	['В работе', 'bg-emerald-500/15 text-success'],
	['Решена', 'bg-green-500/15 text-success'],
	['Новая', 'bg-sky-500/15 text-info'],
	['На проверке', 'bg-violet-500/18 text-accent'],
	['К выкладке', 'bg-violet-500/18 text-accent'],
	['Отложена', 'bg-amber-500/15 text-warning']
])

</script>
