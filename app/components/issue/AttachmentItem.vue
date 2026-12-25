<template>
	<div class="issue-file">
		<Icon name="heroicons:paper-clip" />
		{{ name }} · {{ Math.ceil(bytes / 1024) }} КБ
		<UiButton
			aria-label="Удалить вложение"
			data-testid="remove-file"
			variant="text"
			icon="x-mark"
			@click="$emit('remove')"
		/>
	</div>
</template>

<script setup lang="ts">

defineProps<{ name: string; bytes: number }>()
defineEmits<{ remove: [] }>()

</script>
