<template>
	<span class="issue-status" :data-status="status">
		{{ statuses[status] }}
		<Icon name="heroicons:chevron-down" size="14" />
	</span>
</template>

<script setup lang="ts">

import { statuses, type Status } from '~/types/issue'

defineProps<{ status: Status }>()

</script>
