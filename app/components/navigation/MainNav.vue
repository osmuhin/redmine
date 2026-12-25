<template>
	<nav class="main-nav" aria-label="Основное меню">
		<button
			v-for="o in items"
			:key="o.id"
			type="button"
			:disabled="o.disabled"
			:aria-current="o.id === current ? 'page' : undefined"
			@click="navigate(o.id)"
		>
			{{ o.label }}
		</button>
	</nav>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'

defineProps<{ items: Option[] }>()

const current = defineModel<string>()
const emit = defineEmits<{ navigate: [string] }>()

function navigate(id: string) {
	current.value = id
	emit('navigate', id)
}

</script>
