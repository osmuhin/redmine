import { test, expect } from './fixtures'

test('comment changes only on submit', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('add-comment').click()
	await t('comment-text').fill('   ')
	await t('submit-comment').click()
	await expect(t('comment-text')).toHaveAttribute('aria-invalid', 'true')
	await t('comment-text').fill('Готово')
	await t('private').check()
	await t('remove-file').click()
	await t('submit-comment').click()
	await expect(t('notes')).toContainText('Готово')
	await expect(t('notes')).not.toContainText('api-response.png')
})
