<template>
	<UiBaseModal v-model="show" :labelledby="id">
		<div class="ui-modal">
			<header>
				<h2 :id>{{ title }}</h2>
				<UiButton icon="x-mark" variant="text" aria-label="Закрыть" @click="show = false" />
			</header>

			<slot />
			<footer v-if="$slots.footer"><slot name="footer" /></footer>
		</div>
	</UiBaseModal>
</template>

<script setup lang="ts">

defineProps<{ title: string }>()

const show = defineModel<boolean>({ required: true })

const id = useId()

</script>
