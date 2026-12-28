<template>
	<AuthCard class="pt-[34px] pb-9">
		<form class="compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:gap-x-6" aria-labelledby="login-title" @submit.prevent>
			<h1 class="col-span-full mb-[34px] text-[28px] leading-9 font-bold sm:mb-8 sm:text-[32px] sm:tracking-tight xs:text-[28px] compact-landscape:mb-6" id="login-title">
				Вход в Redmine
			</h1>

			<AuthCredentials />

			<div class="mt-8 compact-landscape:mt-0 compact-landscape:self-end">
				<UiButton class="w-full text-[15px] font-medium" type="button" size="lg">Войти</UiButton>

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

definePageMeta({ alias: '/login' })
useHead({ title: 'Вход в Redmine' })

</script>
