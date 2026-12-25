<template>
	<div class="issue-tabs" role="tablist" aria-label="Задача">
		<button
			v-for="(o, i) in items"
			type="button"
			role="tab"
			ref="tabs"
			:key="o.id"
			:disabled="o.disabled"
			:data-testid="'tab-' + o.id"
			:aria-selected="value === o.id"
			:tabindex="value === o.id ? 0 : -1"
			@click="value = o.id"
			@keydown.right.prevent="move(i, 1)"
			@keydown.left.prevent="move(i, -1)"
		>
			{{ o.label }}
			<small v-if="o.count !== undefined">{{ o.count }}</small>
		</button>
	</div>
</template>

<script setup lang="ts">

import type { Option } from '~/types/ui'

const props = defineProps<{ items: (Option & { count?: number })[] }>()
const value = defineModel<string>({ required: true })

const tabs = ref<HTMLButtonElement[]>([])

function move(i: number, dir: number) {
	const n = props.items.length

	for (let k = 1; k <= n; k++) {
		const next = (i + k * dir + n) % n
		const item = props.items[next]

		if (item && !item.disabled) {
			value.value = item.id
			tabs.value[next]?.focus()
			break
		}
	}
}

</script>
