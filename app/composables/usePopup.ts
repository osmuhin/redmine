export function usePopup() {
	const root = ref<HTMLElement>()
	const trigger = ref<HTMLElement>()
	const panel = ref<HTMLElement>()

	const open = ref(false)

	function close(restore = true) {
		open.value = false
		panel.value?.hidePopover()

		if (restore) trigger.value?.focus({ preventScroll: true })
	}

	function position() {
		const el = panel.value

		if (!el || !root.value) return

		const box = root.value.getBoundingClientRect()

		const bottom = innerHeight - box.bottom - 12
		const top = box.top - 12

		const above = bottom < 290 && top > bottom

		el.style.setProperty('--popup-width', box.width + 'px')
		el.style.setProperty('--popup-max', Math.max(90, above ? top : bottom) + 'px')
		el.style.setProperty('--popup-left', Math.max(8, Math.min(box.left, innerWidth - el.offsetWidth - 8)) + 'px')
		el.style.setProperty('--popup-top', (above ? box.top - el.offsetHeight - 6 : box.bottom + 6) + 'px')
	}

	function outside(e: Event) {
		if (!root.value?.contains(e.target as Node)) close(false)
	}

	watch(open, async (shown, _, cleanup) => {
		if (!shown) return

		window.addEventListener('pointerdown', outside, true)
		window.addEventListener('focusin', outside, true)
		window.addEventListener('resize', position)
		window.addEventListener('scroll', position, true)

		const observer = new ResizeObserver(position)

		cleanup(() => {
			observer.disconnect()
			window.removeEventListener('pointerdown', outside, true)
			window.removeEventListener('focusin', outside, true)
			window.removeEventListener('resize', position)
			window.removeEventListener('scroll', position, true)
		})

		await nextTick()

		if (open.value && panel.value) {
			panel.value.showPopover()
			position()
			observer.observe(panel.value)
		}
	})

	return { root, trigger, panel, open, close }
}
