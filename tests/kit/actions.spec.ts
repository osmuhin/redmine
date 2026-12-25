import { test, expect } from './fixtures'

test('issue context reaches dialogs', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('actions').getByRole('button', { name: 'Записать время' }).click()
	await expect(page.locator('dialog[open]')).toContainText('#1842')

	await expect(page.locator('dialog[open]').getByRole('combobox', { name: 'Задача' })).toHaveCount(0, {
		timeout: 500
	})

	await page.keyboard.press('Escape')
	await t('actions').getByRole('button', { name: 'Добавить комментарий' }).click()
	await expect(page.locator('dialog[open]')).toContainText('#1842')

	await expect(page.locator('dialog[open]').getByRole('combobox', { name: 'Задача' })).toHaveCount(0, {
		timeout: 500
	})

	await page.keyboard.press('Escape')
	await expect(t('action-result')).toBeEmpty()
})

test('long action results fit mobile viewport', async ({ page, t }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('actions').getByRole('button', { name: 'Добавить комментарий' }).click()
	await t('comment-text').fill('https://example.org/' + 'x'.repeat(160))
	await t('submit-comment').click()
	await expect(t('action-result')).toContainText('example.org')
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
