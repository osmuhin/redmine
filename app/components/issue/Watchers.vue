<template>
	<div class="issue-watchers">
		<span v-for="p in people.filter((p) => ids.includes(p.id))" :key="p.id">
			<b>{{ p.label[0] }}</b>
			{{ p.label }}
			<button type="button" :aria-label="'Убрать ' + p.label" @click="ids = ids.filter((id) => id !== p.id)">
				×
			</button>
		</span>

		<UiButton variant="accent" :disabled="!available.length" icon="plus" @click="adding = !adding">
			Добавить
		</UiButton>

		<UiSelect
			v-if="adding"
			:model-value="null"
			:options="available"
			label="Наблюдатель"
			@update:model-value="
				(v) => {
					if (v) ids = [...ids, v]
					adding = false
				}
			"
		/>
	</div>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'

const props = defineProps<{ people: Option[] }>()
const ids = defineModel<string[]>({ required: true })

const available = computed(() => props.people.filter((p) => !ids.value.includes(p.id)))

const adding = ref(false)

</script>
