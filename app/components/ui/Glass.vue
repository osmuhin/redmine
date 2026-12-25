<template>
	<div class="ui-glass" :style="{ '--angle': (angle ?? 20) + 'deg', '--intensity': intensity ?? 1 }">
		<slot />
	</div>
</template>

<script setup lang="ts">

defineProps<{ angle?: number; intensity?: number }>()

</script>
