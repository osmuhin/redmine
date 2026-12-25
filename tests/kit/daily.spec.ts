import { test, expect } from './fixtures'

test('only saved minutes count', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('hours').pressSequentially('01')
	await expect(t('minutes')).toBeFocused()
	await t('minutes').fill('60')
	await expect(t('quick-save')).toBeDisabled()
	await expect(t('today')).toContainText('5:15')
	for (const n of [15, 30, 60, 60]) await t('plus-' + n).click()
	await expect(t('today')).toContainText('8:00')
	await expect(t('today')).toHaveAttribute('data-state', 'reached')
})

test('duration limits and workdays', async () => {
	const { duration, missing } = await import('../../app/utils/time')

	expect([duration('00', '00'), duration('00', '59'), duration('01', '60')]).toEqual([null, 59, null])
	expect(missing([], ['2026-12-18', '2026-12-18', '2026-12-21', '2026-12-22'], '2026-12-21', 480)).toBe(480)
})

test('control sizes follow tracking layouts', async ({ page, t }) => {
	await page.goto('/ui-kit#time')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await expect(t('plus-15')).toHaveCSS('height', '36px', { timeout: 800 })
	await t('rounded').click()
	await expect(t('timer')).toHaveCSS('border-radius', '22px')
	await expect(t('today')).toHaveCSS('border-radius', '21px')
	await page.setViewportSize({ width: 390, height: 844 })
	await expect(t('today')).toHaveCSS('border-radius', '23px')
})
