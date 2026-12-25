import { test, expect } from './fixtures'

test('keyboard toggles history', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('hide-changes').press('Space')
	await expect(t('history').getByRole('listitem')).toHaveCount(1)
	await expect(t('history')).toContainText('Комментарий')
	await t('glare').click()
	await expect(page.locator('html')).toHaveAttribute('data-glare', 'false')
	await t('reset').click()
	await expect(t('history').getByRole('listitem')).toHaveCount(2)
	await expect(t('locked-check')).toBeDisabled()
})
