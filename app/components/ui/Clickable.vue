<template>
	<component
		class="ui-clickable"
		:class="{ 'is-releasing': releasing }"
		:style="{ '--press-scale': intensity, '--release-duration': duration + 'ms' }"
		:is="href ? 'a' : 'button'"
		:href="!disabled ? href : undefined"
		:aria-disabled="disabled || undefined"
		:role="href && disabled ? 'link' : undefined"
		:disabled="!href && disabled"
		:type="href ? undefined : (type ?? 'button')"
		@pointerdown="releasing = false"
		@animationend.self="finishRelease"
		@click="activate"
	>
		<slot />
	</component>
</template>

<script setup lang="ts">

import type { ClickableProps } from '~/types/ui'

const props = withDefaults(defineProps<ClickableProps>(), {
	intensity: 0.95,
	duration: 200
})

const emit = defineEmits<{ click: [MouseEvent] }>()

const releasing = ref(false)

function finishRelease(event: AnimationEvent) {
	if (event.animationName === 'ui-release') releasing.value = false
}

function activate(event: MouseEvent) {
	if (props.disabled) {
		event.preventDefault()

		return
	}

	// Enter can trigger another click while the previous release is still running.
	if (releasing.value) {
		const element = event.currentTarget as HTMLElement

		const release = element.getAnimations().find(
			(animation) => animation instanceof CSSAnimation && animation.animationName === 'ui-release'
		)

		release?.cancel()
		release?.play()
	}

	releasing.value = true
	emit('click', event)
}

</script>
