<template>
	<AuthCard class="pt-[34px] pb-9">
		<form class="compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:gap-x-6" ref="form" aria-labelledby="login-title" method="post" novalidate @submit.prevent="!isSubmitting && submit()">
			<h1 class="col-span-full mb-[34px] text-[28px] leading-9 font-bold sm:mb-8 sm:text-[32px] sm:tracking-tight xs:text-[28px] compact-landscape:mb-6" id="login-title">
				Вход в Redmine
			</h1>

			<AuthCredentials v-model:login="login" v-model:password="password" :login-props :password-props :busy="isSubmitting" />

			<div class="mt-8 compact-landscape:mt-0 compact-landscape:self-end">
				<p class="mb-3 text-sm text-danger" v-if="error" role="alert">{{ error }}</p>
				<UiButton class="w-full text-[15px] font-medium" type="submit" size="lg" :loading="isSubmitting">Войти</UiButton>

				<p class="mt-3 text-center text-xs leading-4 text-secondary">Для повторного входа приложение сохранит пароль Redmine в зашифрованном виде.</p>

				<div class="my-10 flex items-center gap-[19px] text-sm leading-[22px] text-secondary sm:my-6 compact-landscape:my-[13px]">
					<span class="h-px flex-1 bg-border" />
					или
					<span class="h-px flex-1 bg-border" />
				</div>

				<AuthYandexButton>Войти через Яндекс</AuthYandexButton>
			</div>
		</form>
	</AuthCard>
</template>

<script setup lang="ts">

import { toTypedSchema } from '@vee-validate/yup'
import { object, string, type InferType } from 'yup'

definePageMeta({
	alias: '/login',
	/** На главной проверяет сессию и направляет вошедшего пользователя к задачам. Адрес `/login` оставляет для повторного входа. */
	async middleware(to) {
		// /login остаётся доступным, если Redmine отклонил запрос при живой локальной сессии.
		if (to.path !== '/') {
			return
		}

		if (import.meta.server) {
			useResponseHeader('Cache-Control').value = 'private, no-store'
		}

		const { data } = await useFetch('/api/auth/session', { key: 'home-session', retry: 0 })

		if (data.value?.user) {
			return navigateTo('/tasks', { replace: true })
		}
	}
})

useHead({ title: 'Вход в Redmine' })

const schema = object({
	login: string().trim().required('Введите логин').max(255, 'Слишком длинный логин'),
	password: string().required('Введите пароль').max(4096, 'Слишком длинный пароль')
})

const { defineField, handleSubmit, isSubmitting } = useAppForm<InferType<typeof schema>>({
	initialValues: { login: '', password: '' },
	validationSchema: toTypedSchema(schema)
})

const [login, loginProps] = defineField('login')
const [password, passwordProps] = defineField('password')
const returnIssue = useRoute().query.issue
const form = useTemplateRef('form')
const error = ref('')

const messages: Record<number, string> = {
	401: 'Неверный логин или пароль.',
	403: 'Вход не завершён. Проверьте, требуется ли подтверждение в Redmine.',
	429: 'Слишком много попыток. Попробуйте через минуту.',
	502: 'Не удалось подтвердить вход в Redmine. Попробуйте позже.',
	503: 'Вход в Redmine ещё не настроен.'
}

watch([login, password], () => { error.value = '' })

/**
 * Отправляет проверенные реквизиты один раз и при ошибке выделяет пароль для исправления.
 * После входа очищает пароль и кеш пользователя, затем открывает запрошенную задачу или список.
 */
const submit = handleSubmit(async values => {
	error.value = ''

	try {
		await $fetch('/api/auth/login', { method: 'POST', body: values, retry: 0 })
	} catch (cause) {
		const status = cause && typeof cause === 'object' && 'statusCode' in cause ? Number(cause.statusCode) : 0

		error.value = messages[status] || 'Не удалось войти. Проверьте соединение и попробуйте ещё раз.'
		form.value?.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.select()

		return
	}

	password.value = ''
	clearNuxtData(['auth-session', 'my-issues', 'my-time-today'])

	const destination = typeof returnIssue === 'string' && /^[1-9]\d*$/.test(returnIssue) && Number.isSafeInteger(Number(returnIssue)) ? '/tasks/' + returnIssue : '/tasks'

	await navigateTo(destination, { replace: true })
}, async () => {
	await nextTick()
	form.value?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
})

</script>
