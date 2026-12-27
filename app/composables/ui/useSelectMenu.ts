import { computed, ref, watch, type Ref } from 'vue'
import { useSelectOptions, type SelectOption, type SelectOptions } from './useSelectOptions'

interface SelectControls {
	listId: string
	trigger: Readonly<Ref<HTMLButtonElement | null>>
	panel: Readonly<Ref<HTMLElement | null>>
	search: Readonly<Ref<{ focus(): void } | null>>
}

/** Связывает выбор варианта с нативным поповером, клавиатурой и фокусом. */
export function useSelectMenu<T extends SelectOption>(
	props: { options: SelectOptions<T>; disabled?: boolean; searchable?: boolean },
	model: Ref<T['id'] | null>,
	{ trigger, panel, search, listId }: SelectControls
) {
	const { query, selected, items, groups, active, resetSearch, highlight, move } = useSelectOptions(() => props.options, model)
	const open = ref(false)

	// Для aria-activedescendant нужны разные DOM-идентификаторы у числа 1 и строки "1".
	const optionId = (option: T) => listId + '-' + typeof option.id + '-' + encodeURIComponent(option.id)

	const activeId = computed(() => open.value && active.value ? optionId(active.value) : undefined)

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

	watch(() => props.disabled, disabled => {
		if (disabled && open.value) close(false)
	})

	function scrollToActive() {
		const id = activeId.value

		if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
	}

	// Наведение меняет подсветку, но не должно двигать список под курсором.
	watch([open, items, query], scrollToActive, { flush: 'post' })

	return { open, query, selected, groups, active, activeId, optionId, highlight, choose, onToggle, onKeydown }
}
