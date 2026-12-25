import { test, expect } from './fixtures'

test('retain selection while rounding', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('subject').fill('Задача')
	await t('subject').focus()
	await t('subject').selectText()
	await t('rounded').click()
	await expect(t('subject')).toBeFocused()
	await expect(t('subject')).toHaveValue('Задача')
	await expect(t('subject')).toHaveJSProperty('selectionStart', 0)
	await expect(t('subject')).toHaveJSProperty('selectionEnd', 6)
	await expect(t('subject').locator('..')).toHaveCSS('border-radius', '21px')
	await expect(t('subject-error')).toHaveAttribute('aria-invalid', 'true')
})

test('animated height follows lines and reduced motion', async ({ page, t }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await page.goto('/ui-kit#forms')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	const h = () => t('height').evaluate((el) => el.clientHeight)

	const start = await h()

	await page.getByText('Добавить строку', { exact: true }).click()
	await expect.poll(h).toBeGreaterThan(start)
	await page.getByText('Убрать', { exact: true }).click()
	await expect.poll(h).toBe(start)
	await expect(t('height')).toHaveCSS('transition-duration', '0s')
})

test('focus sample and real switch label preserve selection', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	const field = t('subject')

	await field.fill('Новая задача')
	await field.evaluate((el) => (el as HTMLInputElement).setSelectionRange(2, 7))

	await page
		.getByText('Блик по краю', { exact: true })
		.filter({ has: t('glare') })
		.click()

	await expect.soft(field).toBeFocused({ timeout: 500 })
	await expect(field).toHaveJSProperty('selectionStart', 2)
	await expect(field).toHaveJSProperty('selectionEnd', 7)

	await expect(t('fields').getByLabel('В фокусе').locator('..')).toHaveCSS(
		'border-top-color',
		'rgb(212, 185, 245)',
		{ timeout: 500 }
	)
})

test('invalid input retains keyboard focus ring', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await t('fields').getByLabel('В фокусе').press('Tab')
	await expect(t('subject-error')).toBeFocused()
	await expect(t('subject-error').locator('..')).toHaveCSS('outline-style', 'solid', { timeout: 500 })
})
