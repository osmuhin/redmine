<template>
	<label class="ui-check">
		<input v-bind="$attrs" v-model="checked" type="checkbox" :disabled />
		<slot />
	</label>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })
defineProps<{ disabled?: boolean }>()

const checked = defineModel<boolean>({ required: true })

</script>
