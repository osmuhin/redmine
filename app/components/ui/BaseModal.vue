<template>
	<dialog
		class="ui-dialog ui-glass"
		v-if="opened || leaving"
		ref="dialog"
		:inert="leaving"
		:aria-labelledby="labelledby"
		@cancel.prevent="opened = false"
		@click.self="opened = false"
	>
		<slot />
	</dialog>
</template>

<script setup lang="ts">

defineProps<{ labelledby: string }>()

const opened = defineModel<boolean>({ required: true })

const dialog = ref<HTMLDialogElement>()
const leaving = ref(false)

watch(opened, (value) => {
	leaving.value = !value
}, { flush: 'sync' })

watchPostEffect(async () => {
	const element = dialog.value

	if (!element) return

	if (opened.value) {
		if (!element.open) element.showModal()

		return
	}

	// Keep the dialog in the top layer until its exit transition finishes.
	const exit = element.getAnimations().filter(
		(animation) => animation instanceof CSSTransition && animation.transitionProperty === 'opacity'
	)

	await Promise.allSettled(exit.map((animation) => animation.finished))

	if (opened.value || element !== dialog.value) return

	element.close()
	leaving.value = false
})

onBeforeUnmount(() => dialog.value?.close())

</script>
