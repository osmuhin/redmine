<template>
	<UiClickable
		class="ui-button ui-glass"
		:type="type"
		:href="href"
		:disabled="disabled"
		:intensity
		:duration
		:data-variant="variant ?? 'primary'"
	>
		<Icon v-if="icon" :name="icon.includes(':') ? icon : 'heroicons:' + icon" size="17" aria-hidden="true" />
		<slot />
	</UiClickable>
</template>

<script setup lang="ts">

import type { ClickableProps } from '~/types/ui'

defineProps<ClickableProps & { variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'text'; icon?: string }>()

</script>
