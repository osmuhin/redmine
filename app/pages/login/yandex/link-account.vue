<template>
	<AuthCard class="pt-8 pb-[26px] text-[15px] compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:gap-x-6" v-if="pending">
		<header>
			<p class="flex items-center gap-3 font-medium">
				<Icon name="brand:yandex" size="28" mode="svg" aria-hidden="true" />
				<span class="wrap-anywhere">Яндекс ID · {{ pending.login }}</span>
			</p>

			<h1 class="mt-6 text-[28px] leading-9 font-bold sm:mt-4 sm:tracking-tight compact-landscape:mt-3 compact-landscape:text-2xl compact-landscape:leading-8" id="login-title">Войдите в Redmine</h1>

			<p class="mt-4 leading-[22px] text-pretty text-secondary sm:mt-2 compact-landscape:mt-2 compact-landscape:text-sm compact-landscape:leading-5">
				<template v-if="pending.reauth">Подтвердите доступ к тому же аккаунту Redmine, который вы связали с Яндекс ID.</template>
				<template v-else>Введите логин и пароль Redmine, чтобы связать аккаунты. Для повторного входа приложение сохранит пароль в зашифрованном виде.</template>
			</p>
		</header>

		<form class="mt-[26px] sm:mt-5 compact-landscape:row-span-2 compact-landscape:mt-0" ref="form" aria-labelledby="login-title" method="post" novalidate @submit.prevent="!isSubmitting && !leaving && submit()">
			<AuthCredentials v-model:login="login" v-model:password="password" :login-props :password-props :busy="isSubmitting || leaving" />
			<UiAlert class="mt-4" type="error" :show="!!error">{{ error }}</UiAlert>

			<UiButton class="mt-[30px] w-full text-[15px] font-medium sm:mt-6 compact-landscape:mt-4" type="submit" size="lg" :loading="isSubmitting" :disabled="leaving">
				{{ pending.reauth ? 'Подтвердить и войти' : 'Войти и связать аккаунты' }}
			</UiButton>
		</form>

		<aside class="mt-6 rounded-[var(--ui-radius-base)] bg-accent-soft px-4 py-3.5 sm:mt-4 compact-landscape:row-span-2 compact-landscape:mt-3 compact-landscape:self-start compact-landscape:p-3" v-if="!pending.reauth">
			<h2 class="leading-5 font-semibold">Нет аккаунта Redmine?</h2>
			<p class="mt-1 text-sm leading-5 text-secondary">Попросите администратора создать аккаунт, затем войдите с полученными данными.</p>
		</aside>

		<UiButton class="mt-3.5 min-h-11 w-full text-[15px] compact-landscape:mt-2 compact-landscape:self-start" variant="text" :disabled="isSubmitting" :loading="leaving" @click="cancel">Вернуться ко входу</UiButton>
	</AuthCard>
</template>

<script setup lang="ts">

useHead({ title: 'Вход через Яндекс · Нужен аккаунт Redmine' })

if (import.meta.server) {
	useResponseHeader('Cache-Control').value = 'private, no-store'
}

const { data: pending } = await useFetch('/api/auth/yandex/pending', { retry: 0 })

if (!pending.value) {
	await navigateTo('/login', { replace: true })
}

const error = ref('')
const leaving = ref(false)
const { form, login, password, loginProps, passwordProps, isSubmitting, submit } = usePasswordLogin(error, pending.value?.reference)

async function cancel() {
	if (!pending.value) {
		return
	}

	const { reference, issue } = pending.value

	leaving.value = true

	try {
		await $fetch('/api/auth/yandex/cancel', { method: 'POST', body: { reference }, retry: 0 })
		await navigateTo({ path: '/login', query: { issue } }, { replace: true })
	} catch {
		error.value = 'Не удалось отменить привязку. Проверьте соединение и попробуйте ещё раз.'
	} finally {
		leaving.value = false
	}
}

</script>
