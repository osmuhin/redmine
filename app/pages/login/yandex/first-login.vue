<template>
	<AuthCard class="pt-9 pb-[22px] text-center compact-landscape:grid compact-landscape:grid-cols-2 compact-landscape:items-center compact-landscape:gap-6">
		<div>
			<Icon class="mx-auto block" name="brand:yandex" size="56" mode="svg" aria-hidden="true" />
			<h1 class="mt-5 text-[26px] leading-9 font-bold text-balance xs:text-2xl xs:leading-8 compact-landscape:mt-3 compact-landscape:leading-8">Подключить Яндекс ID?</h1>

			<p class="mt-5 leading-6 text-balance text-secondary compact-landscape:mt-3 compact-landscape:leading-[22px]">В следующий раз вы сможете войти через Яндекс без пароля Redmine.</p>
		</div>

		<div class="mt-6 compact-landscape:mt-0">
			<AuthYandexButton>Подключить Яндекс ID</AuthYandexButton>
			<UiButton class="mt-2.5 min-h-11 w-full text-[15px]" variant="text">Пропустить</UiButton>
		</div>

		<template #footer>
			<p class="mt-5 max-w-sm text-center text-sm leading-[21px] text-balance text-secondary compact-landscape:mt-3 compact-landscape:leading-5">
				Подключить вход через Яндекс можно позже в профиле в разделе «Способы входа».
			</p>
		</template>
	</AuthCard>
</template>

<script setup lang="ts">

useHead({ title: 'Первый вход · Яндекс ID' })

</script>
