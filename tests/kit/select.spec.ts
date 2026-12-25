import { test, expect } from './fixtures'

test('skip disabled option', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('choice').press('Enter')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('Enter')
	await expect(t('choice')).toContainText('Третий')
	await t('choice-clear').click()
	await expect(t('choice')).toHaveAttribute('aria-expanded', 'false')
	await expect(t('choice-value')).toHaveText('Не выбрано')
})

test('disabled controls block clearing values', async ({ page, t }) => {
	await page.goto('/ui-kit#forms')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	for (const id of ['choice', 'date']) {
		await t(id + '-lock').click()
		await expect(t(id)).toBeDisabled()
		await expect.soft(t(id + '-clear')).toBeDisabled({ timeout: 500 })
		await t(id + '-lock').click()
		await expect(t(id + '-clear')).toBeEnabled()
	}
})
