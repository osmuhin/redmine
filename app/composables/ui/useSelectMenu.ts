import { computed, ref, watch, type Ref } from 'vue'
import { useSelectItems, type SelectItem, type SelectItems } from './useSelectItems'

interface SelectControls {
	listId: string
	trigger: Readonly<Ref<HTMLButtonElement | null>>
	panel: Readonly<Ref<HTMLElement | null>>
	search: Readonly<Ref<{ focus(): void } | null>>
}

/** Связывает выбор варианта с нативным поповером, клавиатурой и фокусом. */
export function useSelectMenu<T extends SelectItem>(
	props: { items: SelectItems<T>; grouped?: boolean; disabled?: boolean; searchable?: boolean },
	model: Ref<T['id'] | null>,
	{ trigger, panel, search, listId }: SelectControls
) {
	const { query, selected, enabled, groups, active, resetSearch, highlight, move } = useSelectItems(() => props.items, model, props)
	const open = ref(false)

	// Для aria-activedescendant нужны разные DOM-идентификаторы у числа 1 и строки "1".
	const itemId = (item: T) => listId + '-' + typeof item.id + '-' + encodeURIComponent(item.id)

	const activeId = computed(() => open.value && active.value ? itemId(active.value) : undefined)

	function choose(item: T | null) {
		if (props.disabled || item?.disabled) return

		model.value = item?.id ?? null
		close()
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.isComposing || props.disabled) return

		const { key } = event

		if (key === 'ArrowDown' || key === 'ArrowUp') {
			event.preventDefault()

			if (open.value) {
				move(key === 'ArrowDown' ? 1 : -1)
				scrollToActive()
			} else {
				trigger.value?.click()
			}

			return
		}

		if (!open.value) return

		if (key === 'Tab') {
			// Браузер сам переведёт фокус на следующий или предыдущий элемент.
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

	// При открытии с клавиатуры beforetoggle может сработать до того, как поле примет фокус.
	function onToggle(event: ToggleEvent) {
		open.value = event.newState === 'open'

		if (open.value) resetSearch()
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

		// Первый символ пришёл вне поля поиска, поэтому добавляем его вручную.
		event.preventDefault()
		search.value.focus()
		query.value += event.key
	}

	watch([open, search], ([shown, field], _, cleanup) => {
		if (!shown || !field) return

		field.focus()
		document.addEventListener('keydown', resumeSearch)
		cleanup(() => document.removeEventListener('keydown', resumeSearch))
	}, { flush: 'post' })

	watch(() => props.searchable, searchable => {
		if (searchable || !open.value) return

		resetSearch()
		trigger.value?.focus({ preventScroll: true })
	})

	watch(() => props.disabled, disabled => {
		if (disabled && open.value) close(false)
	})

	function scrollToActive() {
		const id = activeId.value

		if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
	}

	// Наведение меняет подсветку, но не должно двигать список под курсором.
	watch([open, enabled, query], scrollToActive, { flush: 'post' })

	return { open, query, selected, groups, active, activeId, itemId, highlight, choose, onToggle, onKeydown }
}
