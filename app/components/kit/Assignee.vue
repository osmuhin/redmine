<template>
	<span class="grid shrink-0 place-items-center rounded-full font-semibold text-on-accent" :class="[person.color, compact ? 'size-7 text-[11px]' : 'size-8 text-xs']" aria-hidden="true">
		{{ initials }}
	</span>

	<span class="min-w-0 text-left">
		<span class="block truncate" :class="compact ? 'leading-[15px]' : 'leading-[18px]'">{{ person.label }}</span>
		<span class="block truncate text-muted" :class="compact ? 'text-[11px] leading-[13px]' : 'text-xs leading-4'">{{ person.position }}</span>
	</span>
</template>

<script setup lang="ts">

const props = defineProps<{
	person: { label: string; position: string; color: string }
	compact?: boolean
}>()

const initials = computed(() => props.person.label.split(' ').map(word => word[0]).join(''))

</script>
