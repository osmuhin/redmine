<template>
	<UiHeightAnimation>
		<UiReveal>
			<p class="mt-1.5 text-xs leading-4 wrap-anywhere text-danger" v-if="error" :id role="alert">{{ error }}</p>
		</UiReveal>
	</UiHeightAnimation>
</template>

<script setup lang="ts">

defineProps<{
	id?: string
	error?: string
}>()

</script>
