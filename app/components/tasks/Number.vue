<template>
	<UiClickable class="inline-flex items-center gap-1 text-link hover:underline" v-if="base" :href="`${base}/issues/${id}`" target="_blank" rel="noopener noreferrer" title="Открыть задачу в Redmine в новой вкладке">
		#{{ id }}
		<Icon name="heroicons:arrow-up-right" size="14" aria-hidden="true" />
	</UiClickable>

	<span v-else>#{{ id }}</span>
</template>

<script setup lang="ts">

defineProps<{ id: number }>()

const base = useState<string>('redmineBase')

</script>
