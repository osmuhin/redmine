<template>
	<AuthCard class="pt-9 pb-[22px] text-center compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:items-center compact-landscape:gap-6" v-if="session?.user">
		<div>
			<Icon class="mx-auto block" name="brand:yandex" size="56" mode="svg" aria-hidden="true" />

			<h1 class="mt-5 text-[26px] leading-9 font-bold text-balance xs:text-2xl xs:leading-8 compact-landscape:mt-3 compact-landscape:leading-8">
				{{ linked ? 'Яндекс ID подключён' : 'Подключить Яндекс ID?' }}
			</h1>

			<p class="mt-5 leading-6 text-balance text-secondary compact-landscape:mt-3 compact-landscape:leading-[22px]">
				<template v-if="linked">При отключении завершатся все сеансы, открытые через Яндекс. Вы сможете войти по паролю Redmine.</template>
				<template v-else>В следующий раз вы сможете войти через Яндекс без пароля Redmine.</template>
			</p>
		</div>

		<div class="mt-6 compact-landscape:mt-0">
			<UiAlert class="mb-4 text-left" type="error" :show="!!error">{{ error }}</UiAlert>

			<UiButton class="w-full" v-if="linked" variant="danger" size="lg" :loading="saving" @click="finish">Отключить Яндекс ID</UiButton>
			<AuthYandexButton v-else :loading="busy" :disabled="saving" @click="start('link', userId)">Подключить Яндекс ID</AuthYandexButton>

			<UiButton class="mt-2.5 min-h-11 w-full text-[15px]" variant="text" :disabled="busy || saving" @click="prompt ? finish() : navigateTo(destination)">
				{{ prompt ? 'Пропустить' : 'Вернуться к задачам' }}
			</UiButton>
		</div>

		<template v-if="prompt" #footer>
			<p class="mt-5 max-w-sm text-center text-sm leading-[21px] text-balance text-secondary compact-landscape:mt-3 compact-landscape:leading-5">
				Подключить вход через Яндекс можно позже в профиле в разделе «Способы входа».
			</p>
		</template>
	</AuthCard>
</template>

<script setup lang="ts">

import { issueNumber, taskDestination } from '#shared/auth'

definePageMeta({ alias: '/profile/sign-in' })
useHead({ title: 'Способы входа · Яндекс ID' })

if (import.meta.server) useResponseHeader('Cache-Control').value = 'private, no-store'

const route = useRoute()
const { start, busy, error } = useYandexAuth()
const destination = taskDestination(issueNumber(route.query.issue))
const { data: session } = await useFetch('/api/auth/session', { key: 'yandex-session', retry: 0 })

if (!session.value?.user) await navigateTo('/login', { replace: true })
else if (!session.value.yandex) await navigateTo(destination, { replace: true })

const userId = session.value?.user?.id
const linked = session.value?.yandex?.linked
const prompt = !linked && route.path === '/login/yandex/first-login'
const saving = ref(false)

async function finish() {
	if (saving.value) return

	saving.value = true
	error.value = ''

	try {
		const options = { method: 'POST' as const, body: { userId }, retry: 0 }
		let signedOut = false

		if (linked) signedOut = (await $fetch('/api/auth/yandex/unlink', options)).signedOut
		else await $fetch('/api/auth/yandex/skip', options)

		clearNuxtData(['auth-session', 'my-issues', 'my-time-today'])
		await navigateTo(signedOut ? '/login' : destination, { replace: true })
	} catch (cause) {
		const status = cause && typeof cause === 'object' && 'statusCode' in cause ? cause.statusCode : undefined

		if (status === 401) return navigateTo('/login', { replace: true })

		error.value = status === 409 ? 'Настройки входа изменились. Обновите страницу.' : 'Не удалось сохранить выбор. Попробуйте ещё раз.'
	} finally {
		saving.value = false
	}
}

</script>
