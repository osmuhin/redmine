import { readCredentials, requireAuthPost } from '#server/auth/http'
import { signIn } from '#server/auth/signIn'
import { yandexEnabled } from '#server/auth/yandex'

/**
 * Проверяет запрос и лимиты входа, авторизует пользователя в Redmine и выдаёт сессионную cookie обёртки.
 * После сохранения новой сессии пытается закрыть прежнюю веб-сессию. Возвращает профиль и признак предложения привязать Яндекс ID.
 */
export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const { credentials } = await readCredentials(event)
	const { user, offerYandex } = await signIn(event, options, credentials)

	return { user, offerYandex: (yandexEnabled() && offerYandex) || undefined }
})
