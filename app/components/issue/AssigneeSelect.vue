<template>
	<UiSelect
		v-model="id"
		:options="people"
		label="Исполнитель"
		search-label="Поиск по имени"
		searchable
		clearable
	/>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'

defineProps<{ people: Option[] }>()

const id = defineModel<string | null>({ required: true })

</script>
