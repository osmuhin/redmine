import { test, expect } from './fixtures'

test('escape closes one layer', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('open-modal').click()
	await t('modal-select').press('Enter')
	await page.keyboard.press('Escape')
	await expect(t('modal-select')).toBeFocused()
	await page.keyboard.press('Tab')
	await expect(page.locator('dialog :focus')).toHaveCount(1)
	await page.keyboard.press('Shift+Tab')
	await expect(t('modal-select')).toBeFocused()
	await expect(page.locator('dialog[open]')).toBeVisible()
	await page.keyboard.press('Escape')
	await expect(t('open-modal')).toBeFocused()
	await expect(page.locator('dialog[open]')).toHaveCount(0)
})
