<template>
	<AuthCard class="pt-8 pb-[26px] text-[15px] compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:gap-x-6">
		<header>
			<p class="flex items-center gap-3 font-medium">
				<Icon name="brand:yandex" size="28" mode="svg" aria-hidden="true" />
				Вы вошли через Яндекс
			</p>

			<h1 class="mt-6 text-[28px] leading-9 font-bold sm:mt-4 sm:tracking-tight compact-landscape:mt-3 compact-landscape:text-2xl compact-landscape:leading-8" id="login-title">Войдите в Redmine</h1>

			<p class="mt-4 leading-[22px] text-pretty text-secondary sm:mt-2 compact-landscape:mt-2 compact-landscape:text-sm compact-landscape:leading-5">
				К этому Яндекс ID пока не привязан аккаунт Redmine. Введите логин и пароль Redmine, чтобы связать аккаунты.
			</p>
		</header>

		<form class="mt-[26px] sm:mt-5 compact-landscape:row-span-2 compact-landscape:mt-0" aria-labelledby="login-title" @submit.prevent>
			<AuthCredentials />
			<UiButton class="mt-[30px] w-full text-[15px] font-medium sm:mt-6 compact-landscape:mt-4" type="button" size="lg">Войти и связать аккаунты</UiButton>
		</form>

		<aside class="mt-6 rounded-[var(--ui-radius-base)] bg-accent-soft px-4 py-3.5 sm:mt-4 compact-landscape:row-span-2 compact-landscape:mt-3 compact-landscape:self-start compact-landscape:p-3">
			<h2 class="leading-5 font-semibold">Нет аккаунта Redmine?</h2>
			<p class="mt-1 text-sm leading-5 text-secondary">Попросите администратора создать аккаунт, затем войдите с полученными данными.</p>
		</aside>

		<UiButton class="mt-3.5 min-h-11 w-full text-[15px] compact-landscape:mt-2 compact-landscape:self-start" variant="text" to="/login">Вернуться ко входу</UiButton>
	</AuthCard>
</template>

<script setup lang="ts">

useHead({ title: 'Вход через Яндекс · Нужен аккаунт Redmine' })

</script>
