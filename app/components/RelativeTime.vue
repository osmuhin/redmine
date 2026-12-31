<template>
	<span data-allow-mismatch="text">{{ text }}</span>
</template>

<script setup lang="ts">

import { relativeTime } from '~/utils/relativeTime'

const props = defineProps<{ value: string | Date | number | null }>()

const text = ref(relativeTime(props.value).text)

onMounted(() => {
	watch(() => props.value, (value, _, onCleanup) => {
		let timer: ReturnType<typeof setTimeout>

		function update() {
			const result = relativeTime(value)

			text.value = result.text

			if (result.nextUpdate !== null) {
				timer = setTimeout(update, result.nextUpdate - Date.now())
			}
		}

		update()
		onCleanup(() => clearTimeout(timer))
	}, { immediate: true })
})

</script>
