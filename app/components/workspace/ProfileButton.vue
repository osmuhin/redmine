<template>
	<div class="items-center gap-3 lg:mr-2 lg:gap-2 xs:mr-0">
		<span class="h-6 w-px bg-border-strong" />

		<UiDropdown v-if="session?.user" align="end" :items @select="select">
			<UiClickable class="grid place-items-center rounded-full lg:size-11" :aria-label="'Профиль ' + session.user.name" :disabled="pending">
				<UiAvatar class="size-9 bg-linear-to-br from-[#64566f] to-[#41364e] text-sm text-primary" :name="session.user.name" />
			</UiClickable>
		</UiDropdown>

		<UiClickable class="grid place-items-center rounded-full lg:size-11" v-else aria-label="Войти в Redmine" to="/login">
			<UiAvatar class="size-9 bg-linear-to-br from-[#64566f] to-[#41364e] text-sm text-primary" name="Д" />
		</UiClickable>
	</div>
</template>

<script setup lang="ts">

import { useToastManager } from 'reka-ui'

const { data: session } = useAuthSession()
const pending = ref(false)
const toast = useToastManager()
const route = useRoute()

const items = computed(() => {
	const logout = { id: 'logout', label: 'Выйти', icon: 'arrow-right-on-rectangle' }

	return session.value?.yandex ? [{ id: 'methods', label: 'Способы входа', icon: 'key' }, logout] : [logout]
})

/** Открывает настройки входа или завершает сессию и очищает кеш пользователя. */
async function select({ id }: { id: string }) {
	if (pending.value) {
		return
	}

	if (id === 'methods') {
		return navigateTo({ path: '/profile/sign-in', query: { issue: route.params.id } })
	}

	pending.value = true

	try {
		await $fetch('/api/auth/logout', { method: 'POST', body: {}, retry: 0 })
		clearAuthData()
		await navigateTo('/login', { replace: true })
	} catch {
		toast.add({ status: 'error', title: 'Не удалось выйти', description: 'Проверьте соединение и повторите попытку.' })
	} finally {
		pending.value = false
	}
}

</script>
