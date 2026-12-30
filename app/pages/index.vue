<template>
	<AuthCard class="pt-[34px] pb-9">
		<form class="compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:gap-x-6" ref="form" aria-labelledby="login-title" method="post" novalidate @submit.prevent="!busy && !isSubmitting && submit()">
			<h1 class="col-span-full mb-[34px] text-[28px] leading-9 font-bold sm:mb-8 sm:text-[32px] sm:tracking-tight xs:text-[28px] compact-landscape:mb-6" id="login-title">
				Вход в Redmine
			</h1>

			<AuthCredentials v-model:login="login" v-model:password="password" :login-props :password-props :busy="busy || isSubmitting" />

			<div class="compact-landscape:self-end">
				<UiAlert class="mt-5 compact-landscape:mt-0 compact-landscape:mb-2 compact-landscape:px-3 compact-landscape:py-1.5" type="error" :show="!!error">
					{{ error }}
				</UiAlert>

				<UiButton class="mt-8 w-full text-[15px] font-medium compact-landscape:mt-0" type="submit" size="lg" :loading="isSubmitting" :disabled="busy">Войти</UiButton>

				<p class="mt-3 text-center text-xs leading-4 text-secondary">Для повторного входа приложение сохранит пароль Redmine в зашифрованном виде.</p>

				<div class="my-10 flex items-center gap-[19px] text-sm leading-[22px] text-secondary sm:my-6 compact-landscape:my-[13px]">
					<span class="h-px flex-1 bg-border" />
					или
					<span class="h-px flex-1 bg-border" />
				</div>

				<AuthYandexButton :disabled="isSubmitting" :loading="busy" @click="start('login')">Войти через Яндекс</AuthYandexButton>
			</div>
		</form>
	</AuthCard>
</template>

<script setup lang="ts">

definePageMeta({
	alias: '/login',
	/** На главной направляет вошедшего пользователя к задачам. Оставляет `/login` доступным, если Redmine отклонил запрос при живой локальной сессии. */
	async middleware(to) {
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

const { error, busy, start } = useYandexAuth()
const { form, login, password, loginProps, passwordProps, isSubmitting, submit } = usePasswordLogin(error)

</script>
