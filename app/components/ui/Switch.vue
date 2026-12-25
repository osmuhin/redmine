<template>
	<label class="ui-switch ui-glass">
		<slot />

		<span>
			<input v-bind="$attrs" v-model="checked" type="checkbox" role="switch" :disabled />
			<i />
		</span>
	</label>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })
defineProps<{ disabled?: boolean }>()

const checked = defineModel<boolean>({ required: true })

</script>
