<template>
	<UiSelect
		label="Статус"
		:options
		:model-value="status"
		@update:model-value="
			(v) => {
				if (v && Object.hasOwn(statuses, v)) status = v as Status
			}
		"
	/>
</template>

<script setup lang="ts">

import { statuses, type Status } from '~/types/issue'

const status = defineModel<Status>({ required: true })

const options = Object.entries(statuses).map(([id, label]) => ({ id, label }))

</script>
