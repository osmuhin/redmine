<template>
	<div
		ref="root"
		@keydown.esc="
			(e) => {
				if (open) {
					e.stopPropagation()
					e.preventDefault()
					close()
				}
			}
		"
	>
		<UiLabel :for="id">{{ label }}</UiLabel>

		<div class="ui-picker">
			<input
				class="ui-box"
				v-bind="$attrs"
				:id
				type="text"
				readonly
				placeholder="ДД.ММ.ГГГГ"
				:value="model ? formatDate(model) : ''"
				ref="trigger"
				:disabled
				@click="toggle"
				@keydown.enter.prevent="toggle"
				@keydown.space.prevent="toggle"
				:aria-expanded="open"
				aria-haspopup="dialog"
			/>

			<Icon class="calendar-icon" name="heroicons:calendar" size="18" />

			<button
				class="ui-clear"
				v-if="model"
				:disabled
				type="button"
				aria-label="Очистить дату"
				:data-testid="$attrs['data-testid'] ? $attrs['data-testid'] + '-clear' : undefined"
				@click="setDay(null)"
			>
				<Icon name="heroicons:x-mark" />
			</button>
		</div>

		<div class="ui-popup calendar" ref="panel" popover="manual" role="dialog" :aria-label="label">
			<header>
				<button type="button" aria-label="Предыдущий месяц" @click="move(-1)">‹</button>
				<strong aria-live="polite">{{ month }}</strong>
				<button type="button" data-testid="next-month" aria-label="Следующий месяц" @click="move(1)">›</button>
			</header>

			<div @keydown="arrows">
				<span v-for="d in ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']" :key="d">{{ d }}</span>

				<template v-for="(day, i) in days" :key="i">
					<button
						v-if="day"
						type="button"
						:data-testid="day"
						:aria-label="formatDate(day)"
						:tabindex="day === current ? 0 : -1"
						:aria-pressed="model === day"
						@click="setDay(day)"
					>
						{{ Number(day.slice(-2)) }}
					</button>

					<span v-else />
				</template>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">

defineOptions({ inheritAttrs: false })

const props = defineProps<{ label: string; disabled?: boolean }>()
const model = defineModel<string | null>({ required: true })

const { root, trigger, panel, open, close } = usePopup()

watch(
	() => props.disabled,
	(disabled) => {
		if (disabled && open.value) close(false)
	}
)

const id = useId()
const cursor = ref(new Date(0))

const month = computed(() =>
	cursor.value.toLocaleString('ru-RU', { year: 'numeric', month: 'long', timeZone: 'UTC' })
)

const current = computed(() => cursor.value.toISOString().slice(0, 10))
const days = computed(() => monthCells(cursor.value.getUTCFullYear(), cursor.value.getUTCMonth() + 1))

function move(delta: number) {
	cursor.value = new Date(Date.UTC(cursor.value.getUTCFullYear(), cursor.value.getUTCMonth() + delta, 1))
}

function focusDay() {
	nextTick(() => panel.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus())
}

async function toggle() {
	if (props.disabled) return
	if (open.value) return close()

	const now = new Date()

	cursor.value = model.value
		? new Date(model.value + 'T00:00:00Z')
		: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))

	open.value = true
	await nextTick()
	focusDay()
}

function arrows(e: KeyboardEvent) {
	const shift = ({ ArrowUp: -7, ArrowDown: 7, ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key]

	if (!shift) return

	e.preventDefault()
	cursor.value = new Date(cursor.value.getTime() + shift * 86400000)
	focusDay()
}

function setDay(day: string | null) {
	model.value = day
	close()
}

</script>
