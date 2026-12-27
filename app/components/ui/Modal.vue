<template>
	<dialog
		class="ui-modal"
		v-if="open || keepMounted"
		ref="dialog"
		:aria-labelledby="titleId"
		:inert="!open"
		closedby="any"
		@cancel.prevent="open = false"
		@close="onClose"
	>
		<UiGlass class="ui-modal__panel">
			<header class="flex items-center justify-between gap-3">
				<h2 class="text-lg font-semibold text-primary" :id="titleId">{{ title }}</h2>
				<UiButton class="shrink-0" variant="text" size="sm" icon="x-mark" aria-label="Закрыть" @click="open = false" />
			</header>

			<div class="-m-1 min-h-0 overflow-y-auto overscroll-contain p-1">
				<slot />
			</div>

			<footer class="flex flex-wrap justify-end gap-2" v-if="$slots.footer">
				<slot name="footer" />
			</footer>
		</UiGlass>
	</dialog>
</template>

<script setup lang="ts">

defineProps<{ title: string }>()

const open = defineModel<boolean>({ required: true })

const titleId = useId()
const dialog = useTemplateRef('dialog')
const keepMounted = ref(false)

function onClose() {
	// Событие close может прийти уже после повторного открытия.
	if (dialog.value?.open === false) open.value = false
}

watchPostEffect(async () => {
	const element = dialog.value

	if (!element) return

	if (open.value) {
		keepMounted.value = true

		if (!element.open) element.showModal()

		return
	}

	// Оставляем диалог в верхнем слое до завершения перехода, чтобы фон не пропадал раньше окна.
	await Promise.allSettled(element.getAnimations().map(animation => animation.finished))

	if (open.value || element !== dialog.value) return

	element.close()
	keepMounted.value = false
})

onBeforeUnmount(() => dialog.value?.close())

</script>

<style>

@layer components {
	html:has(.ui-modal[open]) {
		overflow: hidden;
	}

	.ui-modal {
		position: fixed;
		margin: auto;
		width: min(var(--dialog-width, 488px), 100% - 32px);
		max-height: calc(100dvh - 32px);
		overflow: hidden;
		border-radius: min(var(--ui-radius-lg), 24px);
		background: var(--color-raised);
		color: var(--color-body);
		box-shadow: 0 32px 80px #0009;

		&::backdrop {
			background: #060606ad;
			backdrop-filter: blur(5px);
		}

		@media (prefers-reduced-motion: no-preference) {
			&[open] {
				transition: opacity 250ms ease, scale 300ms cubic-bezier(.23, .13, .15, 1);

				&::backdrop {
					transition: opacity 300ms ease;
				}

				&[inert] {
					opacity: 0;
					scale: .98;
					transition: opacity 160ms ease, scale 160ms cubic-bezier(.22, .9, .32, 1.1);
				}

				&[inert]::backdrop {
					opacity: 0;
					transition-duration: 160ms;
				}

				@starting-style {
					opacity: 0;
					scale: .85;

					&::backdrop {
						opacity: 0;
					}
				}
			}
		}
	}

	.ui-modal__panel {
		display: flex;
		flex-direction: column;
		max-height: inherit;
		gap: 18px;
		padding: 20px;
		border-radius: inherit;
		overflow-wrap: anywhere;
	}
}

</style>
