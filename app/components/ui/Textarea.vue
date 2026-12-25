<template>
	<UiInput v-model="value" multiline :label :error>
		<template #before><slot name="before" /></template>
		<template #after><slot name="after" /></template>
	</UiInput>
</template>

<script setup lang="ts">

const value = defineModel<string>({ default: '' })

defineProps<{ label: string; error?: string }>()

</script>
