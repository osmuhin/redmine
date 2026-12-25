<template>
	<article class="kit-card kit-wide" data-testid="buttons">
		<h2>
			Кнопки
			<small>UiButton · UiClickable</small>
		</h2>

		<div class="kit-matrix">
			<span />
			<span v-for="name in ['Обычная', 'Наведение', 'Отключена']" :key="name">{{ name }}</span>

			<template v-for="(label, variant) in variants" :key="variant">
				<strong>{{ variant }}</strong>

				<div v-for="n in 3" :key="n" :class="{ 'kit-hover': n === 2 }">
					<UiButton data-sample :variant :disabled="n === 3" @click="clicks++">{{ label }}</UiButton>
				</div>
			</template>
		</div>

		<h3>Проверка нажатия</h3>

		<div class="kit-row">
			<UiButton data-testid="save" icon="check" @click="clicks++">Сохранить</UiButton>
			<UiButton href="#forms" variant="accent">К формам</UiButton>

			<UiButton href="#forms" variant="secondary" disabled data-testid="blocked-link" @click="clicks++">
				Недоступно
			</UiButton>

			<span>
				Нажатий ·
				<output data-testid="click-count">{{ clicks }}</output>
			</span>
		</div>
	</article>
</template>

<script setup lang="ts">

const variants = {
	primary: 'Сохранить',
	secondary: 'Отмена',
	accent: 'Следить',
	danger: 'Остановить',
	text: 'Прикрепить'
}

const clicks = ref(0)

</script>
