import { test, expect } from './fixtures'

test('same issue on both layouts', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await page.setViewportSize({ width: 1440, height: 900 })
	await expect(t('row-1842')).toHaveCSS('height', '68px')
	await t('tab-details').press('ArrowRight')
	await expect(t('tab-subtasks')).toHaveAttribute('aria-selected', 'true')
	await page.setViewportSize({ width: 390, height: 844 })
	await expect(t('row-1842')).toBeHidden()
	await expect(t('card-1842')).toContainText('Исправить авторизацию через API')
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('mobile details include update and watchers', async ({ page, t }) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await expect.soft(t('card-1842')).toContainText('23 дек., 15:20', { timeout: 500 })
	await t('tab-watchers').click({ timeout: 800 })
	await expect(page.getByRole('tabpanel')).toContainText('Мария')
})
