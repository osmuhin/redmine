<template>
	<svg
		class="ui-spinner inline-block shrink-0 align-middle motion-safe:animate-[spin_650ms_linear_infinite]"
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="3"
		role="status"
		:aria-label="label"
	>
		<circle cx="12" cy="12" r="9.5" opacity=".25" />
		<path d="M2.5 12 A9.5 9.5 0 0 1 12 2.5" stroke-linecap="round" />
	</svg>
</template>

<script setup lang="ts">

withDefaults(defineProps<{ label?: string }>(), { label: 'Загрузка' })

</script>
