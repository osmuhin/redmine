<template>
	<section class="mt-5 space-y-4 border-t border-border pt-5 sm:mt-4 sm:pt-4" v-if="resources.length" aria-labelledby="resources-title">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-xl leading-7 font-semibold sm:text-lg" id="resources-title">Ресурсы проекта</h2>

			<div class="flex flex-wrap gap-2 sm:w-full" v-if="actions.length">
				<UiButton
					class="min-w-max sm:min-h-11 sm:flex-auto"
					v-for="action in actions"
					:key="action.label"
					:href="action.href"
					size="sm"
					variant="secondary"
					target="_blank"
					rel="noopener noreferrer"
				>
					<img :src="actionIcons[action.label]" width="18" height="18" alt="" />
					{{ action.label }}
					<Icon class="text-secondary" name="heroicons:arrow-up-right" size="14" aria-hidden="true" />
				</UiButton>
			</div>
		</div>

		<dl class="grid grid-cols-5 gap-5 lg:grid-cols-3 sm:gap-3" v-if="fields.length">
			<div class="min-w-0" v-for="field in fields" :key="field.label" :class="{ 'sm:col-span-full': field.href }">
				<dt class="mb-1 text-sm leading-5 text-secondary sm:text-[13px]">{{ field.label }}</dt>

				<dd class="font-semibold">
					<span class="relative mr-2 inline-block size-2 rounded-full align-middle" v-if="field.dot" :class="field.dot" aria-hidden="true">
						<svg class="scent absolute bottom-full left-0 h-2.5 w-2 text-brown" v-if="field.dot === 'bg-brown'" viewBox="0 0 8 10" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
							<path d="M2 9C4.5 7 0 5.5 2 3.5" />
							<path d="M5.5 7.5C8.5 5 3.5 3.5 6 1" />
						</svg>
					</span>

					<a class="text-link hover:underline" v-if="field.href" :href="field.href" target="_blank" rel="noopener noreferrer">{{ field.value }}</a>
					<template v-else>{{ field.value }}</template>
				</dd>
			</div>
		</dl>

		<div class="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-lg bg-highlight py-2 pr-2 pl-3 sm:grid-cols-[1fr_auto] sm:pt-1 sm:pb-3" v-if="folder">
			<span class="flex items-center gap-2 text-sm text-secondary sm:text-[13px]">
				<Icon name="heroicons:folder" size="18" aria-hidden="true" />
				Файловый сервер
			</span>

			<code class="min-w-0 text-sm leading-5 wrap-anywhere whitespace-pre-wrap select-all sm:order-last sm:col-span-full sm:pr-1">
				<a class="text-link hover:underline" v-if="folder.href" :href="folder.href" target="_blank" rel="noopener noreferrer">{{ folder.href }}</a>
				<template v-else>{{ folder.value }}</template>
			</code>

			<UiTooltip text="Скопировать путь">
				<UiButton class="shrink-0 sm:min-h-11 sm:min-w-11" size="sm" variant="secondary" icon="clipboard-document" aria-label="Скопировать путь" @click="copyPath(folder.href ?? folder.value)" />
			</UiTooltip>
		</div>
	</section>
</template>

<script setup lang="ts">

import { useToastManager } from 'reka-ui'
import figma from '~/assets/images/figma.svg'
import sugar from '~/assets/images/sugar.svg'
import webCanape from '~/assets/images/web-canape.svg'
import { clientTypeDot, projectResources } from '~/utils/projectResources'

const props = defineProps<{ description: string }>()

const toast = useToastManager()

const actionIcons: Record<string, string> = { Figma: figma, Sugar: sugar, CanapeCRM: webCanape }

const resources = computed(() => projectResources(props.description))
const actions = computed(() => resources.value.filter(field => actionIcons[field.label]))
const folder = computed(() => resources.value.find(field => field.label === 'Файловый сервер'))

const fields = computed(() => resources.value
	.filter(field => field !== folder.value && !actions.value.includes(field))
	.map(field => ({ ...field, dot: field.label === 'Тип клиента' ? clientTypeDot(field.value) : undefined })))

async function copyPath(path: string) {
	try {
		await navigator.clipboard.writeText(path)
		toast.add({ status: 'success', title: 'Путь скопирован' })
	} catch {
		toast.add({ status: 'error', title: 'Не удалось скопировать путь', description: 'Выделите путь и скопируйте его вручную.' })
	}
}

</script>

<style scoped>

@media (prefers-reduced-motion: no-preference) {
	.scent path {
		transform-origin: center bottom;
		animation: rise 1.8s linear infinite;
	}

	.scent path:last-child {
		animation-delay: -0.8s;
	}
}

@keyframes rise {
	0% {
		opacity: 0;
		transform: translateY(2px) scaleY(0.6);
	}

	25%, 60% {
		opacity: 1;
	}

	100% {
		opacity: 0;
		transform: translateY(-2px);
	}
}

</style>
