<template>
	<main class="login flex min-h-dvh items-center justify-center p-4 text-primary sm:px-6 xs:px-4">
		<form
			class="w-full max-w-md rounded-[20px] bg-panel/60 px-9 pt-[34px] pb-9 inset-ring inset-ring-white/11 sm:bg-transparent sm:p-0 sm:inset-ring-transparent"
			aria-labelledby="login-title"
			@submit.prevent
		>
			<h1 class="mb-[34px] text-[28px] leading-9 font-bold sm:mb-8 sm:text-[32px] sm:tracking-tight xs:text-[28px]" id="login-title">Вход в Redmine</h1>

			<UiInput label="Логин" placeholder="Введите логин" autocomplete="username" enterkeyhint="next" autocapitalize="none" spellcheck="false" />

			<UiInput
				class="mt-6"
				label="Пароль"
				:type="showPassword ? 'text' : 'password'"
				placeholder="Введите пароль"
				autocomplete="current-password"
				enterkeyhint="done"
			>
				<template #after>
					<UiClickable
						class="-mr-2.5 grid size-11 place-items-center rounded-full hover:text-primary"
						:aria-label="showPassword ? 'Скрыть пароль' : 'Показать пароль'"
						@click="showPassword = !showPassword"
					>
						<Icon v-show="!showPassword" name="heroicons:eye" size="22" aria-hidden="true" />
						<Icon v-show="showPassword" name="heroicons:eye-slash" size="22" aria-hidden="true" />
					</UiClickable>
				</template>
			</UiInput>

			<div class="login-actions mt-8">
				<UiButton class="w-full text-[15px] font-medium" type="button" size="lg">Войти</UiButton>

				<div class="login-divider my-10 flex items-center gap-[19px] text-sm leading-[22px] text-secondary sm:my-6">
					<span class="h-px flex-1 bg-border" />
					или
					<span class="h-px flex-1 bg-border" />
				</div>

				<UiButton class="w-full px-12 text-[15px] font-medium [--button-bg:white] [--button-fg:#151515] sm:px-11" type="button" size="lg">
					<Icon class="absolute left-3.5" name="brand:yandex" size="24" mode="svg" aria-hidden="true" />
					Войти через Яндекс
				</UiButton>
			</div>
		</form>
	</main>
</template>

<script setup lang="ts">

definePageMeta({ alias: '/login' })
useHead({ title: 'Вход в Redmine', htmlAttrs: { lang: 'ru' } })

const showPassword = ref(false)

</script>

<style scoped>

.login {
	background: #0c0d12 url('~/assets/images/login-background.svg') center / cover no-repeat;

	& :deep(.ui-field-label) {
		margin-bottom: 10px;
		font-size: 14px;
	}

	& :deep(input) {
		padding-block: 13px;
		font-size: 15px;

		@media (max-width: 40rem), (pointer: coarse) {
			font-size: 16px;
		}
	}

	@media (min-width: 35rem) and (max-width: 64rem) and (max-height: 36rem) {
		& form {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: 24px;
			max-width: 768px;
			padding: 0;
			background: transparent;
			box-shadow: none;
		}

		& h1 {
			grid-column: 1 / -1;
			margin-bottom: 24px;
		}

		& .login-actions {
			grid-area: 2 / 2 / span 2;
			align-self: end;
			margin-top: 0;
		}

		& .login-divider {
			margin-block: 13px;
		}
	}
}

</style>
