<template>
	<div class="credentials">
		<UiInput
			v-if="!passwordOnly"
			v-model="login"
			v-bind="loginProps"
			label="Логин"
			placeholder="Введите логин"
			autocomplete="username"
			enterkeyhint="next"
			autocapitalize="none"
			spellcheck="false"
			required
			:readonly="busy"
		/>

		<UiInput
			v-model="password"
			v-bind="passwordProps"
			:class="{ 'mt-6': !passwordOnly }"
			:label="passwordOnly ? 'Пароль Redmine' : 'Пароль'"
			:type="showPassword ? 'text' : 'password'"
			placeholder="Введите пароль"
			autocomplete="current-password"
			enterkeyhint="done"
			required
			:readonly="busy"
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
	</div>
</template>

<script setup lang="ts">

defineProps<{
	loginProps?: { error?: string }
	passwordProps?: { error?: string }
	passwordOnly?: boolean
	busy?: boolean
}>()

const login = defineModel<string>('login')
const password = defineModel<string>('password')

const showPassword = ref(false)

</script>

<style scoped>

.credentials {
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
}

</style>
