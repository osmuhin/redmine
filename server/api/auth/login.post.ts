import { readCredentials, requireAuthPost } from '../../auth/http'
import { signIn } from '../../auth/signIn'
import { yandexEnabled } from '../../auth/yandex'

export default defineEventHandler(async event => {
	const { options } = requireAuthPost(event)
	const { credentials } = await readCredentials(event)
	const { user, offerYandex } = await signIn(event, options, credentials)

	return { user, offerYandex: (yandexEnabled() && offerYandex) || undefined }
})
