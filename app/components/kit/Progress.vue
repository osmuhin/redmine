<template>
	<article class="kit-card">
		<h2>
			Прогресс
			<small>UiProgressLinear · UiCircularProgress</small>
		</h2>

		<div class="kit-row">
			<UiCircularProgress data-testid="circular" label="Круговой" :value />
			<UiProgressLinear data-testid="linear" label="Линейный" :value />
			<strong>{{ value }}%</strong>
			<UiSpinner data-testid="spinner" label="Загрузка" />
		</div>

		<label class="kit-row mt-5">
			Прогресс
			<input v-model.number="value" type="range" data-testid="progress-value" min="0" max="100" />
		</label>
	</article>
</template>

<script setup lang="ts">

const value = ref(50)

</script>
