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

		<form class="mt-6 compact-landscape:mt-0" ref="form" method="post" novalidate @submit.prevent="!busy && (needsPassword ? submit() : save('change'))">
			<AuthCredentials
				class="mb-5 text-left"
				v-if="needsPassword"
				v-model:password="password"
				:password-props
				password-only
				:busy
			/>

			<UiAlert class="mb-4 text-left" type="error" :show="!!error">{{ error }}</UiAlert>

			<UiButton class="w-full" v-if="linked" type="submit" variant="danger" size="lg" :loading="busy">Отключить Яндекс ID</UiButton>
			<AuthYandexButton v-else type="submit" :loading="busy">Подключить Яндекс ID</AuthYandexButton>

			<UiButton class="mt-2.5 min-h-11 w-full text-[15px]" type="button" variant="text" :disabled="busy" @click="prompt ? save('skip') : navigateTo(destination)">
				{{ prompt ? 'Пропустить' : 'Вернуться к задачам' }}
			</UiButton>
		</form>

		<template v-if="prompt" #footer>
			<p class="mt-5 max-w-sm text-center text-sm leading-[21px] text-balance text-secondary compact-landscape:mt-3 compact-landscape:leading-5">
				Подключить вход через Яндекс можно позже в профиле в разделе «Способы входа».
			</p>
		</template>
	</AuthCard>
</template>

<script setup lang="ts">

import { toTypedSchema } from '@vee-validate/yup'
import { object, string } from 'yup'
import { issueNumber, taskDestination } from '#shared/auth'

definePageMeta({ alias: '/profile/sign-in' })
useHead({ title: 'Способы входа · Яндекс ID' })

if (import.meta.server) {
	useResponseHeader('Cache-Control').value = 'private, no-store'
}

const route = useRoute()
const { start, error, needsPassword, handleError } = useYandexAuth()
const destination = taskDestination(issueNumber(route.query.issue))
const { data: session } = await useFetch('/api/auth/session', { key: 'yandex-session', retry: 0 })

if (!session.value?.user) {
	await navigateTo('/login', { replace: true })
} else if (!session.value.yandex) {
	await navigateTo(destination, { replace: true })
}

const userId = session.value?.user?.id
const linked = session.value?.yandex?.linked
const prompt = !linked && route.path === '/login/yandex/first-login'
const form = useTemplateRef('form')
const saving = ref(false)

needsPassword.value = !!session.value?.yandex?.needsPassword

if (route.query.yandex === 'cancelled') {
	error.value = 'Подключение Яндекс ID отменено.'
}

const { defineField, handleSubmit, isSubmitting, setFieldError, resetForm } = useAppForm<{ password: string }>({
	initialValues: { password: '' },
	validationSchema: toTypedSchema(object({ password: string().required('Введите пароль Redmine').max(4096, 'Слишком длинный пароль') }))
})

const [password, passwordProps] = defineField('password')

const busy = computed(() => saving.value || isSubmitting.value)

const submit = handleSubmit(values => save('change', values.password), focusPassword)

function focusPassword() {
	form.value?.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.focus()
}

watch(needsPassword, required => {
	if (required) {
		focusPassword()
	}
}, { flush: 'post' })

async function save(action: 'change' | 'skip', confirmation?: string) {
	if (saving.value) {
		return
	}

	saving.value = true
	error.value = ''

	try {
		const options = { method: 'POST' as const, body: { userId }, retry: 0 }

		if (action === 'skip') {
			await $fetch('/api/auth/yandex/skip', options)

			return navigateTo(destination, { replace: true })
		}

		if (confirmation) {
			await $fetch('/api/auth/reauth', { ...options, body: { userId, password: confirmation } })
			resetForm()
			needsPassword.value = false
		}

		if (!linked) {
			return await start('link', userId)
		}

		const { signedOut } = await $fetch('/api/auth/yandex/unlink', options)

		clearAuthData()
		await navigateTo(signedOut ? '/login' : destination, { replace: true })
	} catch (cause) {
		const status = authErrorStatus(cause)

		if (status === 422) {
			setFieldError('password', 'Неверный пароль Redmine.')
			focusPassword()
		} else {
			return handleError(status, 'Не удалось сохранить выбор. Попробуйте ещё раз.')
		}
	} finally {
		saving.value = false
	}
}

</script>
