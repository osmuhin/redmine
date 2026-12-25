<template>
	<article class="kit-card kit-wide" data-testid="actions">
		<h2>
			Действия с задачей
			<small>IssueActions</small>
		</h2>

		<p class="mb-4">#{{ issue.id }} · {{ issue.title }}</p>
		<IssueActions v-model="issue" :people @action="action" />
		<output class="mt-3 block wrap-anywhere" data-testid="action-result">{{ result }}</output>
		<IssueCommentDialog v-model="comment" :issue @save="result = 'Комментарий добавлен · ' + $event.text" />

		<TimeLogTimeDialog
			v-model="log"
			:initial="emptyDraft(today, issue.id)"
			:issues="[{ id: issue.id, label: '#' + issue.id + ' · ' + issue.title }]"
			@save="result = 'Записано ' + timeLabel($event.minutes)"
		/>
	</article>
</template>

<script setup lang="ts">

import { people, createIssues } from '~/kit/issues'
import { today, emptyDraft } from '~/kit/time'

const issue = ref(createIssues()[0]!)

const comment = ref(false)
const log = ref(false)
const result = ref('')

function action(type: 'comment' | 'log' | 'edit' | 'more') {
	if (type === 'comment') comment.value = true
	else if (type === 'log') log.value = true
	else result.value = type === 'edit' ? 'Редактирование задачи' : 'Дополнительные действия'
}

</script>
