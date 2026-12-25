<template>
	<article class="kit-card" data-testid="comment">
		<h2>
			Комментарии
			<small>IssueCommentDialog</small>
		</h2>

		<UiButton icon="plus" data-testid="add-comment" @click="show = true">Добавить комментарий</UiButton>

		<IssueCommentDialog
			v-model="show"
			:issue
			:attachment="{ name: 'api-response.png', bytes: 149504 }"
			@save="notes.push($event)"
		/>

		<ul data-testid="notes">
			<li class="mt-3 wrap-anywhere" v-for="(note, i) in notes" :key="i">
				{{ note.private ? 'Приватный · ' : '' }}{{ note.text }} {{ note.attachment }}
			</li>
		</ul>
	</article>
</template>

<script setup lang="ts">

import { createIssues } from '~/kit/issues'
import type { Note } from '~/types/issue'

const issue = createIssues()[0]!

const notes = ref<Note[]>([])
const show = ref(false)

</script>
