<template>
	<TabsRoot :model-value="active?.value" :unmount-on-hide="false" activation-mode="manual" @update:model-value="model = $event">
		<div class="overflow-x-auto" ref="viewport">
			<TabsList class="ui-tabs" :aria-label="label">
				<TabsTrigger v-for="item in items" :key="item.value" :value="item.value" :disabled="item.disabled">
					{{ item.label }}
				</TabsTrigger>

				<TabsIndicator class="ui-tabs__indicator" v-if="active" ref="indicator" />
			</TabsList>
		</div>

		<!-- Оставляем место для обводки фокуса внутри обрезаемой области. -->
		<UiHeightAnimation class="-mx-2 -mb-2">
			<TabsContent class="ui-tabs__panel" v-for="item in items" :key="item.value" :value="item.value">
				<slot :name="item.value" />
			</TabsContent>
		</UiHeightAnimation>
	</TabsRoot>
</template>

<script setup lang="ts" generic="T extends string">

import { TabsContent, TabsIndicator, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'

const props = defineProps<{
	label: string
	items: readonly { label: string; value: T; disabled?: boolean }[]
}>()

const model = defineModel<T>({ required: true })

const active = computed(() => props.items.find(item => item.value === model.value && !item.disabled) ?? props.items.find(item => !item.disabled))

watchEffect(() => {
	const tab = active.value

	if (tab && tab.value !== model.value) model.value = tab.value
})

const viewport = useTemplateRef('viewport')
const indicator = useTemplateRef('indicator')

function revealActive() {
	const container = viewport.value
	const tab = container?.querySelector('[aria-selected="true"]')

	if (!container || !tab) return

	const bounds = container.getBoundingClientRect()
	const rect = tab.getBoundingClientRect()

	if (rect.left < bounds.left) container.scrollLeft += rect.left - bounds.left
	else if (rect.right > bounds.right) container.scrollLeft += rect.right - bounds.right
}

watch([active, () => props.items.findIndex(item => item === active.value)], () => {
	revealActive()
	indicator.value?.updateIndicatorStyle()
}, { flush: 'post' })

onMounted(() => {
	const observer = new ResizeObserver(revealActive)

	observer.observe(viewport.value!)
	onBeforeUnmount(() => observer.disconnect())
})

</script>

<style>

@layer components {
	.ui-tabs {
		position: relative;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 1fr;
		width: max-content;
		min-width: 100%;
		box-shadow: inset 0 -1px var(--color-border);

		& [role="tab"] {
			padding: 14px 16px;
			color: var(--color-secondary);
			font-size: 14px;
			font-weight: 500;
			white-space: nowrap;
			cursor: pointer;

			&:enabled:hover {
				color: var(--color-primary);
			}

			&[aria-selected="true"] {
				color: var(--color-accent);
			}

			&:disabled {
				opacity: .45;
				cursor: not-allowed;
			}

			&:focus-visible {
				outline: 2px solid var(--color-accent);
				outline-offset: -3px;
				border-radius: var(--ui-radius-sm);
			}
		}
	}

	.ui-tabs__indicator {
		position: absolute;
		bottom: 0;
		left: 0;
		width: var(--reka-tabs-indicator-size);
		translate: var(--reka-tabs-indicator-position);
		height: 2px;
		border-radius: 999px;
		background: var(--color-accent);

		@media (prefers-reduced-motion: no-preference) {
			transition: translate 220ms cubic-bezier(.22, 1, .36, 1);
		}

		@media (forced-colors: active) {
			border-bottom: 2px solid Highlight;
		}
	}

	.ui-tabs__panel {
		margin: 16px 8px 8px;

		&:focus-visible {
			outline: 2px solid var(--color-accent);
			outline-offset: 4px;
		}

		@media (prefers-reduced-motion: no-preference) {
			&[data-state="active"] {
				animation: ui-tabs-in 160ms ease-out;
			}
		}
	}

	@keyframes ui-tabs-in {
		from {
			opacity: 0;
			translate: 0 4px;
		}
	}
}

</style>
