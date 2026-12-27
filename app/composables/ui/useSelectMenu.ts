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

			if (open.value) move(key === 'ArrowDown' ? 1 : -1)
			else trigger.value?.click()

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

	// CSS выбирает сторону раскрытия. Измеряем её только для направления анимации.
	function syncOrigin() {
		const menu = panel.value
		const button = trigger.value

		if (menu && button) menu.toggleAttribute('data-above', menu.getBoundingClientRect().top < button.getBoundingClientRect().top)
	}

	function onToggle(event: ToggleEvent) {
		open.value = event.newState === 'open'

		// В beforetoggle закрывающаяся панель ещё видна, а открывающуюся измеряем после рендера.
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

		// Первый символ пришёл вне поля поиска, поэтому добавляем его вручную.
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
			// Без поддержки overlay браузер скрывает поповер до завершения анимации.
			menu.setAttribute('data-closing', '')

			// При быстром повторном открытии старый переход может завершиться уже во время нового закрытия.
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

	// После фильтрации тот же активный пункт может оказаться за пределами видимой области.
	watch([activeId, items], ([id]) => {
		if (id) document.getElementById(id)?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
	}, { flush: 'post' })

	return { open, query, selected, groups, active, activeId, optionId, highlight, choose, onToggle, onKeydown }
}
