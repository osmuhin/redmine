<template>
	<UiAvatar :name="person.label" :class="[person.color, { 'size-7 text-[11px]': compact }]" aria-hidden="true" />

	<span class="min-w-0 text-left">
		<span class="block truncate" :class="compact ? 'leading-[15px]' : 'leading-[18px]'">{{ person.label }}</span>
		<span class="block truncate text-muted" :class="compact ? 'text-[11px] leading-[13px]' : 'text-xs leading-4'">{{ person.position }}</span>
	</span>
</template>

<script setup lang="ts">

defineProps<{
	person: { label: string; position: string; color: string }
	compact?: boolean
}>()

</script>
