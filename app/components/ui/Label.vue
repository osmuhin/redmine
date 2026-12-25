<template>
	<label class="ui-label" :for="props.for"><slot /></label>
</template>

<script setup lang="ts">

const props = defineProps<{ for: string }>()

</script>
