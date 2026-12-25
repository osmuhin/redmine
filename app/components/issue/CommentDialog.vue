<template>
	<UiModal class="issue-comment" v-model="show" title="Добавить комментарий">
		<p>#{{ issue.id }} · {{ issue.title }}</p>

		<UiTextarea
			v-model="draft.text"
			data-testid="comment-text"
			label="Комментарий"
			:error
			placeholder="Напишите комментарий…"
			@input="error = ''"
		/>

		<UiCheckbox v-model="draft.private" data-testid="private">Приватный комментарий</UiCheckbox>

		<IssueAttachmentItem
			v-if="draft.attachment"
			:name="draft.attachment"
			:bytes="attachment?.bytes ?? 0"
			@remove="draft.attachment = null"
		/>

		<template #footer>
			<UiButton variant="secondary" @click="show = false">Отмена</UiButton>
			<UiButton data-testid="submit-comment" @click="submit">Добавить комментарий</UiButton>
		</template>
	</UiModal>
</template>

<script setup lang="ts">

import type { Issue, Note } from '~/types/issue'

const props = defineProps<{ issue: Issue; attachment?: { name: string; bytes: number } }>()
const show = defineModel<boolean>({ required: true })
const emit = defineEmits<{ save: [Note] }>()

const empty = (): Note => ({ text: '', private: false, attachment: props.attachment?.name ?? null })

const draft = ref(empty())
const error = ref('')

watch(show, (opened) => {
	if (!opened) return

	draft.value = empty()
	error.value = ''
})

function submit() {
	if (!draft.value.text.trim()) {
		error.value = 'Введите комментарий'

		return
	}

	emit('save', { ...draft.value })
	show.value = false
}

</script>
