<template>
	<article class="kit-card">
		<h2>
			Блик по краю
			<small>UiGlass</small>
		</h2>

		<UiGlass class="kit-glass" :angle :intensity>Liquid Glass</UiGlass>

		<label class="kit-row mt-3" v-for="label in ['Угол', 'Интенсивность']" :key="label">
			{{ label }}
			<input v-if="label === 'Угол'" v-model.number="angle" type="range" min="0" max="360" />
			<input v-else v-model.number="intensity" type="range" min="0" max="1" step=".1" />
			{{ label === 'Угол' ? angle + '°' : intensity + '×' }}
		</label>
	</article>
</template>

<script setup lang="ts">

const angle = ref(20)
const intensity = ref(1)

</script>
