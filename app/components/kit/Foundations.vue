<template>
	<article class="kit-card palette">
		<h2>
			Палитра
			<small>18 цветов</small>
		</h2>

		<div v-for="(group, i) in groups" :key="group">
			<h3>{{ group }}</h3>

			<div class="swatches">
				<div v-for="[key, value] in tokens.slice(i * 6, i * 6 + 6)" :key="key" data-swatch>
					<i :style="{ background: 'var(--' + key + ')' }" />

					<div>
						{{ key?.split('-').slice(1).join('-') }}
						<code>#{{ value }}</code>
					</div>
				</div>
			</div>
		</div>
	</article>

	<article class="kit-card types">
		<h2>
			Типографика
			<small>Inter</small>
		</h2>

		<div v-for="([key, meta], i) in fonts" :key="key" data-type>
			<span :style="{ font: 'var(--' + key + ')' }" :title="key">{{ samples[i] }}</span>
			<code>{{ meta?.replaceAll('/', ' / ') }}</code>
		</div>
	</article>
</template>

<script setup lang="ts">

const groups = ['Поверхности', 'Текст и ссылки', 'Акценты']

const tokens = [
	['surface-canvas', '060606'],
	['surface-panel', '18181C'],
	['surface-raised', '1B1B21'],
	['surface-card', '24242C'],
	['surface-input', '121217'],
	['surface-control', '2B2B32'],
	['text-primary', 'F5F5F9'],
	['text-body', 'DFDEE7'],
	['text-secondary', 'B0B0BF'],
	['text-muted', '9999AC'],
	['text-link', 'D6C7F0'],
	['text-on-accent', '21182C'],
	['accent-primary', 'D4B9F5'],
	['accent-success', '97DBB3'],
	['accent-warning', 'F5BF7C'],
	['accent-danger', 'FFB6B6'],
	['accent-info', 'A5D7FB'],
	['accent-ai', 'D6BDFA']
]

const fonts = [
	['heading-page', '32/40/600'],
	['heading-issue', '30/38/600'],
	['heading-dialog', '21/28/600'],
	['heading-section', '18/24/600'],
	['heading-card', '16/22/600'],
	['body-lead', '15/22/400'],
	['body-default', '14/20/400'],
	['body-strong', '14/20/600'],
	['control-button', '13/18/600'],
	['control-label', '13/18/500'],
	['control-caption', '12/16/400'],
	['control-micro', '11/14/600']
]

const samples = [
	'Задачи',
	'Карточка задачи',
	'Записать время',
	'Исполнитель',
	'Вложения',
	'Последние изменения',
	'Комментарий к задаче',
	'Автор задачи',
	'Сохранить',
	'Приоритет',
	'Обновлено сегодня',
	'СЕГОДНЯ'
]

</script>
