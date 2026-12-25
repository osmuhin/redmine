<template>
	<div class="ui-field">
		<UiLabel :for="field">{{ label }}</UiLabel>

		<div class="ui-box" :class="{ 'ui-invalid': error }">
			<slot name="before" />

			<textarea
				v-if="multiline"
				v-bind="$attrs"
				v-model="model"
				:id="field"
				:aria-invalid="!!error"
				:aria-describedby="error ? field + '-error' : undefined"
			/>

			<input
				v-else
				v-bind="$attrs"
				v-model="model"
				:id="field"
				:aria-invalid="!!error"
				:aria-describedby="error ? field + '-error' : undefined"
			/>

			<Icon v-if="error" name="heroicons:exclamation-circle" size="18" />
			<slot name="after" />
		</div>

		<UiValidationError :id="field + '-error'" :error />
	</div>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })

const props = defineProps<{ label: string; error?: string; multiline?: boolean; id?: string }>()

const uid = useId()

const field = computed(() => props.id ?? uid)

const model = defineModel<string>({ default: '' })

</script>
