<template>
	<article class="kit-card kit-wide" data-testid="watchers">
		<h2>
			Наблюдатели
			<small>IssueWatchers</small>
		</h2>

		<IssueWatchers
			v-model="ids"
			:people="[
				{ id: '1', label: 'Мария Соколова' },
				{ id: '2', label: 'Иван' },
				{ id: '3', label: 'Александр Иванов' }
			]"
		/>
	</article>
</template>

<script setup lang="ts">

const ids = ref(['1', '2'])

</script>
