import { computed, ref, watch, type Ref } from 'vue'
import { useSelectOptions, type SelectOption } from './useSelectOptions'

interface SelectControls {
	listId: string
	trigger: Readonly<Ref<HTMLButtonElement | null>>
	panel: Readonly<Ref<HTMLElement | null>>
	search: Readonly<Ref<{ focus(): void } | null>>
}

export function useSelectMenu<T extends SelectOption>(
	props: { options: readonly T[]; disabled?: boolean; searchable?: boolean },
	model: Ref<T['id'] | null>,
	{ trigger, panel, search, listId }: SelectControls
) {
	const { query, selected, items, active, resetSearch, highlight, move } = useSelectOptions(() => props.options, model)
	const open = ref(false)

	const activeId = computed(() => open.value && active.value ? listId + '-' + items.value.indexOf(active.value) : undefined)

	function choose(option: T | null) {
		if (props.disabled || option?.disabled) return

		model.value = option?.id ?? null
		close()
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.isComposing || props.disabled) return

		const { key } = event

		if (key === 'ArrowDown' || key === 'ArrowUp') {
			event.preventDefault()

			if (open.value) move(key === 'ArrowDown' ? 1 : -1)
			else trigger.value?.click()

			return
		}

		if (!open.value) return

		if (key === 'Tab') {
			close(false)
		} else if (key === 'Escape') {
			event.preventDefault()
			event.stopPropagation()
			close()
		} else if (key === 'Enter' || (key === ' ' && !props.searchable)) {
			event.preventDefault()

			if (active.value) choose(active.value)
		}
	}

	function syncOrigin() {
		const menu = panel.value
		const button = trigger.value

		if (menu && button) menu.toggleAttribute('data-above', menu.getBoundingClientRect().top < button.getBoundingClientRect().top)
	}

	function onToggle(event: ToggleEvent) {
		open.value = event.newState === 'open'

		if (open.value) resetSearch()
		else syncOrigin()
	}

	function close(restoreFocus = true) {
		panel.value?.hidePopover()

		if (restoreFocus) trigger.value?.focus({ preventScroll: true })
	}

	function resumeSearch(event: KeyboardEvent) {
		if (!open.value || !search.value || props.disabled || event.defaultPrevented || event.isComposing) return
		if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return

		const target = event.target

		if (!(target instanceof HTMLElement)) return
		if (target !== document.body && target !== trigger.value && !panel.value?.contains(target)) return
		if (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]')) return

		event.preventDefault()
		search.value.focus()
		query.value += event.key
	}

	watch(open, (shown, _, cleanup) => {
		const menu = panel.value

		if (!menu) return

		if (shown) {
			syncOrigin()
		} else if (!CSS.supports('overlay: auto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
			// Keep the panel rendered until the exit transition finishes in browsers without overlay.
			menu.setAttribute('data-closing', '')

			let cancelled = false

			cleanup(() => {
				cancelled = true
				menu.removeAttribute('data-closing')
			})

			const transitions = menu.getAnimations().map(animation => animation.finished)

			Promise.allSettled(transitions).then(() => {
				if (!cancelled) menu.removeAttribute('data-closing')
			})
		}
	}, { flush: 'post' })

	watch([open, search], ([shown, field], _, cleanup) => {
		if (!shown || !field) return

		field.focus()
		document.addEventListener('keydown', resumeSearch)
		cleanup(() => document.removeEventListener('keydown', resumeSearch))
	}, { flush: 'post' })

	watch(() => props.disabled, disabled => {
		if (disabled && open.value) close(false)
	})

	watch([activeId, items], ([id]) => {
		if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
	}, { flush: 'post' })

	return { open, query, selected, items, active, activeId, highlight, choose, onToggle, onKeydown }
}
