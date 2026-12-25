import { test, expect } from './fixtures'

test('buttons respect disabled and radius', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await expect(t('buttons').locator('[data-sample]')).toHaveCount(15)
	await expect(t('save')).toHaveAttribute('type', 'button')
	await expect(t('save')).toHaveCSS('border-top-left-radius', '12px')
	await t('rounded').click()
	await expect(t('save')).toHaveCSS('border-top-left-radius', '20px')
	await expect(t('save')).toHaveCSS('height', '40px')
	await expect(t('blocked-link')).not.toHaveAttribute('href', /.+/)
	await t('blocked-link').evaluate((el) => (el as HTMLElement).click())
	await expect(t('click-count')).toHaveText('0')
})
