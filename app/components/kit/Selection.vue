<template>
	<article class="kit-card" data-testid="selection">
		<h2>
			Выбор
			<small>UiSwitch · UiCheckbox</small>
		</h2>

		<div class="kit-row">
			<UiSwitch v-model="hide" data-testid="hide-changes">Скрыть изменения</UiSwitch>
			<UiCheckbox v-model="notify">Уведомления</UiCheckbox>
			<UiSwitch v-model="locked" disabled>Отключено</UiSwitch>
			<UiCheckbox v-model="locked" data-testid="locked-check" disabled>Недоступно</UiCheckbox>
		</div>

		<h3>История</h3>

		<ul class="kit-stack" data-testid="history">
			<li>Комментарий · Авторизация восстановлена</li>
			<li v-if="!hide">Статус изменён на «В работе»</li>
		</ul>
	</article>
</template>

<script setup lang="ts">

const hide = ref(false)
const notify = ref(true)
const locked = ref(false)

</script>
