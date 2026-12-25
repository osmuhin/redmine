<template>
	<UiHeightAnimation>
		<p class="ui-error" v-if="error" :id role="alert">{{ error }}</p>
	</UiHeightAnimation>
</template>

<script setup lang="ts">

defineProps<{ id: string; error?: string }>()

</script>
