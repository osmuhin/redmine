<template>
	<div class="ui-date-picker ui-popover-anchor min-w-0" :class="props.class">
		<p class="ui-field-label" :id="labelId">{{ label }}</p>

		<UiGlass
			class="ui-field ui-date-picker__field"
			:glare-angle="7"
			:inert="disabled"
			@keydown.capture.alt.down.stop.prevent="trigger?.click()"
		>
			<DateFieldRoot
				class="ui-date-picker__segments"
				v-slot="{ segments }"
				:key="time ? 'datetime' : 'date'"
				v-bind="fieldAttrs"
				:model-value="date"
				:granularity="time ? 'minute' : 'day'"
				:hour-cycle="24"
				:disabled
				:name
				locale="ru-RU"
				:aria-labelledby="labelId"
				@update:model-value="model = $event?.toString() ?? null"
			>
				<DateFieldInput v-for="(segment, index) in segments" :key="index" :part="segment.part">
					{{ segment.value.trim() === ',' ? '\u00A0' : segment.value }}
				</DateFieldInput>
			</DateFieldRoot>

			<button
				class="ml-auto grid size-6 place-items-center rounded-full hover:bg-control"
				ref="trigger"
				type="button"
				:disabled
				:popovertarget="panelId"
				:aria-expanded="open"
				:aria-controls="panelId"
				:aria-label="'Выбрать дату «' + label + '»'"
				aria-haspopup="dialog"
			>
				<Icon name="heroicons:calendar-days" size="18" />
			</button>

			<UiClickable
				class="grid size-6 place-items-center rounded-full hover:bg-control"
				v-if="model"
				:disabled
				:aria-label="'Очистить дату «' + label + '»'"
				@click="clear"
			>
				<Icon name="heroicons:x-mark" size="16" />
			</UiClickable>
		</UiGlass>

		<UiPopover
			class="ui-date-picker__panel"
			:id="panelId"
			ref="popover"
			role="dialog"
			:aria-labelledby="labelId"
			@update:open="toggle"
			@toggle="focusDay"
			@keydown.esc.stop.prevent="close"
		>
			<template v-if="currentDay">
				<CalendarRoot
					v-slot="{ grid, weekDays }"
					:key="session"
					:model-value="day"
					locale="ru-RU"
					:week-starts-on="1"
					weekday-format="short"
					fixed-weeks
					prevent-deselect
					@update:model-value="pick"
				>
					<header>
						<CalendarPrev as-child>
							<UiButton size="sm" variant="text" icon="chevron-left" aria-label="Предыдущий месяц" />
						</CalendarPrev>

						<CalendarHeading class="first-letter:uppercase" />

						<CalendarNext as-child>
							<UiButton size="sm" variant="text" icon="chevron-right" aria-label="Следующий месяц" />
						</CalendarNext>
					</header>

					<CalendarGrid v-for="month in grid" :key="month.value.toString()">
						<CalendarGridHead>
							<CalendarGridRow>
								<CalendarHeadCell v-for="weekday in weekDays" :key="weekday">{{ weekday }}</CalendarHeadCell>
							</CalendarGridRow>
						</CalendarGridHead>

						<CalendarGridBody>
							<CalendarGridRow v-for="(week, index) in month.rows" :key="index">
								<CalendarCell v-for="day in week" :key="day.toString()" :date="day">
									<CalendarCellTrigger class="ui-date-picker__day" :day :month="month.value" />
								</CalendarCell>
							</CalendarGridRow>
						</CalendarGridBody>
					</CalendarGrid>
				</CalendarRoot>

				<footer class="mt-2 flex items-center justify-between border-t border-border pt-2">
					<UiButton size="sm" variant="text" @click="pick(currentDay)">Сегодня</UiButton>

					<template v-if="time">
						<div class="flex items-center gap-1">
							<UiButton size="sm" variant="text" icon="minus" aria-label="Вычесть 15 минут" :disabled="!clock" @click="shift(-15)" />

							<TimeFieldRoot
								class="ui-date-picker__segments rounded-md bg-input px-2 py-1.5"
								v-slot="{ segments }"
								:model-value="clock"
								locale="ru-RU"
								:hour-cycle="24"
								granularity="minute"
								aria-label="Время"
								@update:model-value="clock = $event instanceof Time ? $event : null"
							>
								<TimeFieldInput v-for="(segment, index) in segments" :key="index" :part="segment.part">{{ segment.value }}</TimeFieldInput>
							</TimeFieldRoot>

							<UiButton size="sm" variant="text" icon="plus" aria-label="Добавить 15 минут" :disabled="!clock" @click="shift(15)" />
						</div>

						<UiButton size="sm" :disabled="!clock" @click="save">Готово</UiButton>
					</template>

					<span class="mr-2 text-xs text-muted tabular-nums" v-else>{{ currentDay.toDate(getLocalTimeZone()).toLocaleDateString('ru-RU') }}</span>
				</footer>
			</template>
		</UiPopover>

		<UiValidationError :id="errorId" :error />
	</div>
</template>

<script setup lang="ts">

import { getLocalTimeZone, Time, toCalendarDate, type DateValue } from '@internationalized/date'
import { CalendarCell, CalendarCellTrigger, CalendarGrid, CalendarGridBody, CalendarGridHead, CalendarGridRow, CalendarHeadCell, CalendarHeading, CalendarNext, CalendarPrev, CalendarRoot, DateFieldInput, DateFieldRoot, TimeFieldInput, TimeFieldRoot } from 'reka-ui'
import { useDatePicker } from '~/composables/ui/useDatePicker'
import { fieldProps, useFieldAttrs } from '~/composables/ui/useFieldAttrs'

const props = defineProps({
	...fieldProps,
	name: String,
	label: { type: String, required: true },
	disabled: Boolean,
	time: Boolean
})

const model = defineModel<string | null>({ required: true })

const { date, currentDay, day, clock, begin, shift, commit } = useDatePicker(model, () => !!props.time)
const { fieldAttrs, errorId } = useFieldAttrs(props)

const labelId = useId()
const panelId = labelId + '-calendar'
const popover = useTemplateRef('popover')
const trigger = useTemplateRef('trigger')
const open = ref(false)
const session = ref(0)

function toggle(shown: boolean) {
	open.value = shown

	if (!shown) return

	begin()

	// Пересоздаём сетку при открытии, чтобы при закрытии она оставалась видна до конца перехода.
	session.value++
}

function focusDay() {
	if (!open.value) return

	const day = popover.value?.element?.querySelector('.ui-date-picker__day[tabindex="0"]')

	if (day instanceof HTMLElement) day.focus({ preventScroll: true })
}

function close() {
	popover.value?.element?.hidePopover()
	trigger.value?.focus({ preventScroll: true })
}

function pick(value: DateValue | undefined) {
	if (!value) return

	day.value = toCalendarDate(value)

	if (!props.time) save()
}

function save() {
	commit()
	close()
}

function clear() {
	model.value = null
	close()
}

watch([() => props.disabled, () => props.time], () => {
	if (open.value) close()
})

</script>

<style>

@layer components {
	.ui-date-picker__field {
		display: flex;
		align-items: center;
		height: 40px;
		padding: 0 14px;
		gap: 8px;
		color: var(--color-secondary);
		font-size: 14px;

		& button { cursor: pointer; }

		& [data-placeholder] { color: var(--color-muted); }
	}

	.ui-date-picker__segments {
		display: flex;
		align-items: center;
		color: var(--color-primary);
		font-variant-numeric: tabular-nums;
		line-height: 20px;

		& [role="spinbutton"]:focus {
			outline: none;
			background: var(--color-accent);
			color: var(--color-on-accent);
			border-radius: 3px;
		}
	}

	.ui-popover.ui-date-picker__panel {
		width: 320px;
		max-height: min(400px, 100% - 14px);
		padding: 12px;
		border-radius: min(var(--ui-radius-lg), 20px);
		color: var(--color-primary);

		& header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 8px;
			font-weight: 600;
		}

		& table {
			width: 100%;
			table-layout: fixed;
			text-align: center;
			font-variant-numeric: tabular-nums;
		}

		& th {
			height: 32px;
			color: var(--color-muted);
			text-transform: capitalize;
			font-size: 12px;
			font-weight: 400;
		}

		& td { padding: 2px; }

		& .ui-date-picker__day {
			display: grid;
			place-items: center;
			height: 32px;
			border-radius: var(--ui-radius-sm);
			cursor: pointer;

			&:hover { background: var(--color-control); }

			&[data-outside-view] { color: var(--color-muted); }

			&[data-today] { box-shadow: inset 0 0 0 1px var(--color-accent); }

			&[data-selected] {
				background: var(--color-accent);
				color: var(--color-on-accent);
			}

			&:focus-visible { outline: 2px solid var(--color-accent); }
		}
	}
}

</style>
