import { test, expect } from './fixtures'

test('accessible progress', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	for (const n of [0, 50, 100]) {
		await t('progress-value').fill(String(n))
		for (const id of ['linear', 'circular']) await expect(t(id)).toHaveAttribute('aria-valuenow', String(n))
	}

	await expect(t('spinner')).toHaveAccessibleName('Загрузка')
})
