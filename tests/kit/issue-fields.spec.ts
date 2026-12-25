import { test, expect } from './fixtures'

test('assignee deduplication', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('assignee').click()
	await expect(t('issue-fields').getByRole('option')).toHaveText(['Я', 'Автор', 'Мария', 'Иван'])
	await t('assignee-search').fill('мар')
	await expect(t('issue-fields').getByRole('option')).toHaveText(['Мария'])
	await t('assignee-search').fill('Никого')
	await expect(t('empty-options')).toBeVisible()
})

test('compact active filters and actions', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	const filters = t('filters').getByRole('combobox')

	await expect(filters.first()).toHaveCSS('background-color', 'rgb(49, 46, 65)', { timeout: 800 })
	await expect(filters.first()).toHaveCSS('height', '34px')
	await expect(t('actions').getByRole('combobox').first()).toHaveCSS('height', '34px')

	for (const select of await filters.all()) {
		await select.click()
		await t('filters').getByRole('option').last().click()
		await expect(select).toHaveCSS('background-color', 'rgb(49, 46, 65)')
		await t('filters').getByRole('button', { name: 'Очистить' }).click()
		await expect(select).toHaveText('Не выбрано')
	}
})
