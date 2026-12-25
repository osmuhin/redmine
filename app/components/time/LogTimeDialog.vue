<template>
	<UiModal v-model="show" title="Записать время">
		<p v-if="initial.issueId">
			{{ issues.find((i) => i.id === initial.issueId)?.label ?? '#' + initial.issueId }}
		</p>

		<UiSelect v-else v-model="draft.issueId" :options="issues" label="Задача" searchable />
		<UiDatePicker v-model="draft.date" label="Дата" />

		<div class="log-duration">
			Длительность
			<TimeDurationInput v-model="draft.minutes" prefix="log-" />
		</div>

		<UiSelect
			v-model="draft.activity"
			:options="activities ?? ['Разработка', 'Тестирование', 'Анализ'].map((id) => ({ id, label: id }))"
			label="Деятельность"
		/>

		<UiTextarea v-model="draft.comment" label="Комментарий" placeholder="Что сделано?" />

		<template #footer>
			<UiButton variant="secondary" @click="show = false">Отмена</UiButton>
			<UiButton :disabled="!record" data-testid="log-save" @click="submit">Сохранить</UiButton>
		</template>
	</UiModal>
</template>

<script setup lang="ts">

import type { Draft } from '~/types/time'
import type { Option } from '~/types/ui'

const props = defineProps<{ initial: Draft; issues: Option[]; activities?: Option[] }>()
const emit = defineEmits<{ save: [Draft] }>()
const show = defineModel<boolean>({ required: true })

type FormDraft = { [K in keyof Draft]: K extends 'comment' ? string : Draft[K] | null }

function copy(): FormDraft {
	const { date, issueId, activity, minutes, comment } = props.initial

	return {
		date: date || null,
		issueId: issueId || null,
		activity: activity || null,
		minutes,
		comment
	}
}

const draft = ref(copy())
const saved = ref(false)

watch(show, (v) => {
	if (v) {
		draft.value = copy()
		saved.value = false
	}
})

const record = computed(() => {
	const { date, issueId, activity, minutes, comment } = draft.value

	if (!date || !issueId || !activity || !minutes || saved.value) return null

	return { date, issueId, activity, minutes, comment }
})

function submit() {
	const value = record.value

	if (!value) return

	saved.value = true
	emit('save', value)
	show.value = false
}

</script>
