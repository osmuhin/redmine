<template>
	<article class="kit-card kit-wide" data-testid="fields">
		<h2>
			Поля ввода
			<small>UiInput · UiTextarea</small>
		</h2>

		<div class="kit-pair">
			<UiInput v-model="title" label="Пустое" data-testid="subject" placeholder="Тема задачи" />
			<UiInput v-model="filled" label="Заполненное" />
			<UiInput class="kit-focus" v-model="focus" label="В фокусе" />

			<UiInput
				data-testid="subject-error"
				label="Ошибка"
				placeholder="Тема задачи"
				error="Введите тему задачи"
			/>

			<UiTextarea v-model="notes" label="Комментарий" placeholder="Напишите комментарий…" />

			<div>
				<h3>UiHeightAnimation</h3>

				<div class="kit-row">
					<UiButton :disabled="lines === 1" variant="secondary" @click="lines--">Убрать</UiButton>
					<UiButton @click="lines++">Добавить строку</UiButton>
				</div>

				<UiHeightAnimation data-testid="height">
					<p class="pt-2" v-for="i in lines" :key="i">Строка {{ i }} · Задача #1842</p>
				</UiHeightAnimation>
			</div>
		</div>
	</article>
</template>

<script setup lang="ts">

const title = ref('')
const filled = ref('Исправить авторизацию')
const focus = ref('Доступ к API')
const notes = ref('')
const lines = ref(1)

</script>
