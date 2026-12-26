<template>
	<div class="ui-magnetic" ref="origin">
		<div class="ui-magnetic__target" ref="target">
			<slot />
		</div>
	</div>
</template>

<script setup lang="ts">

const props = withDefaults(defineProps<{
	radius?: number
	strength?: number
	disabled?: boolean
}>(), {
	radius: 80,
	strength: 16
})

const origin = useTemplateRef('origin')
const target = useTemplateRef('target')

onMounted(() => {
	const bounds = origin.value!
	const element = target.value!
	const motion = window.matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)')

	let frame = 0
	let pointer: PointerEvent | null = null

	function reset() {
		cancelAnimationFrame(frame)
		frame = 0
		pointer = null
		element.style.removeProperty('translate')
	}

	function update() {
		frame = 0

		if (!pointer) return

		// Measure the stationary wrapper so movement never feeds back into the distance.
		const rect = bounds.getBoundingClientRect()
		const x = pointer.clientX - rect.left - rect.width / 2
		const y = pointer.clientY - rect.top - rect.height / 2
		const gap = Math.hypot(Math.max(0, Math.abs(x) - rect.width / 2), Math.max(0, Math.abs(y) - rect.height / 2))

		if (gap >= props.radius) {
			element.style.removeProperty('translate')

			return
		}

		const t = 1 - gap / props.radius
		const falloff = t * t * (3 - 2 * t)
		const pull = falloff * Math.min(0.5, props.strength / Math.max(1, Math.hypot(x, y)))

		element.style.translate = `${x * pull}px ${y * pull}px`
	}

	function move(event: PointerEvent) {
		if (event.pointerType === 'touch') return reset()

		pointer = event

		if (!frame) frame = requestAnimationFrame(update)
	}

	function leave(event: PointerEvent) {
		if (!event.relatedTarget) reset()
	}

	const motionAllowed = ref(motion.matches)

	function syncMotion() {
		motionAllowed.value = motion.matches
	}

	motion.addEventListener('change', syncMotion)
	onBeforeUnmount(() => motion.removeEventListener('change', syncMotion))

	watchEffect(onCleanup => {
		if (!motionAllowed.value || props.disabled || props.strength <= 0 || props.radius <= 0) return

		const controller = new AbortController()
		const { signal } = controller

		window.addEventListener('pointermove', move, { signal, passive: true })
		window.addEventListener('pointerout', leave, { signal })
		window.addEventListener('pointercancel', reset, { signal })
		window.addEventListener('blur', reset, { signal })
		window.addEventListener('scroll', reset, { signal, capture: true })
		window.addEventListener('resize', reset, { signal })

		onCleanup(() => {
			controller.abort()
			reset()
		})
	})
})

</script>

<style>

@layer components {
	.ui-magnetic,
	.ui-magnetic__target {
		display: inline-flex;
	}

	@media (prefers-reduced-motion: no-preference) {
		.ui-magnetic__target {
			transition: translate 180ms ease-out;
		}
	}
}

</style>
