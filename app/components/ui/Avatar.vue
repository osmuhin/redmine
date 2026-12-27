<template>
	<span class="ui-avatar" role="img" :aria-label="name">
		<img class="size-full object-cover" v-if="src" v-show="loaded" :key="src" ref="image" :src alt="" @load="loaded = true" />
		<template v-if="!loaded">{{ initials }}</template>
	</span>
</template>

<script setup lang="ts">

const props = defineProps<{ name: string; src?: string }>()

const image = useTemplateRef('image')
const loaded = ref(false)

// К моменту гидратации картинка уже может быть в кеше.
watch(image, element => {
	loaded.value = !!element?.naturalWidth
})

const initials = computed(() => {
	const words = props.name.trim().split(/\s+/)
	const parts = words.length > 1 ? [words[0], words.at(-1)] : words

	return parts.map(word => word?.[0]).join('').toUpperCase() || '?'
})

</script>

<style>

@layer components {
	.ui-avatar {
		display: inline-grid;
		place-items: center;
		flex: none;
		width: 32px;
		height: 32px;
		overflow: hidden;
		border-radius: 50%;
		background: var(--color-accent);
		color: var(--color-on-accent);
		font-size: 12px;
		font-weight: 600;
	}
}

</style>
