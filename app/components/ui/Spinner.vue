<template>
	<i class="ui-spinner" :aria-label="label" role="status" />
</template>

<script setup lang="ts">

defineProps<{ label: string }>()

</script>
