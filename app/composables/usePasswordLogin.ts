import { toTypedSchema } from '@vee-validate/yup'
import { object, string, type InferType } from 'yup'
import { issueNumber, taskDestination } from '#shared/auth'

export function usePasswordLogin(error: Ref<string>, reference?: string) {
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
	const issue = issueNumber(useRoute().query.issue)
	const form = ref<HTMLFormElement | null>(null)

	const messages: Record<number, string> = {
		401: 'Неверный логин или пароль.',
		403: 'Вход не завершён. Проверьте, требуется ли подтверждение в Redmine.',
		409: 'Не удалось связать аккаунты. Проверьте, что выбрали нужные аккаунты Яндекса и Redmine.',
		410: 'Подтверждение Яндекс ID истекло. Вернитесь ко входу и попробуйте снова.',
		429: 'Слишком много попыток. Попробуйте через минуту.',
		502: 'Не удалось подтвердить вход в Redmine. Попробуйте позже.',
		503: 'Вход в Redmine ещё не настроен.'
	}

	watch([login, password], () => { error.value = '' })

	const submit = handleSubmit(async values => {
		error.value = ''

		let destination = taskDestination(issue)

		try {
			if (reference) {
				const result = await $fetch('/api/auth/yandex/confirm', { method: 'POST', body: { ...values, reference }, retry: 0 })

				destination = result.destination
			} else {
				const { offerYandex } = await $fetch('/api/auth/login', { method: 'POST', body: values, retry: 0 })

				if (offerYandex) destination = '/login/yandex/first-login' + (issue ? '?issue=' + issue : '')
			}
		} catch (cause) {
			const status = cause && typeof cause === 'object' && 'statusCode' in cause ? Number(cause.statusCode) : 0

			error.value = messages[status] || 'Не удалось войти. Проверьте соединение и попробуйте ещё раз.'
			form.value?.querySelector<HTMLInputElement>('input[autocomplete="current-password"]')?.select()

			return
		}

		password.value = ''
		clearNuxtData(['auth-session', 'my-issues', 'my-time-today'])

		await navigateTo(destination, { replace: true })
	}, async () => {
		await nextTick()
		form.value?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
	})

	return { form, login, password, loginProps, passwordProps, isSubmitting, submit }
}
