import { computed, inject, provide, shallowReactive, watch, type InjectionKey, type Ref } from 'vue'

const key: InjectionKey<Set<HTMLDialogElement>> = Symbol('modals')

/** Пока открыт нативный диалог, интерактивны только его потомки, включая уведомления. */
export function provideModalStack() {
	const dialogs = shallowReactive(new Set<HTMLDialogElement>())

	provide(key, dialogs)

	return computed(() => [...dialogs].at(-1))
}

/** Диалог остаётся в верхнем слое до конца анимации закрытия. */
export function useModalStack(dialog: Readonly<Ref<HTMLDialogElement | null>>) {
	const dialogs = inject(key)

	watch(dialog, (element, _, cleanup) => {
		if (!element || !dialogs) return

		dialogs.add(element)
		cleanup(() => dialogs.delete(element))
	})
}
