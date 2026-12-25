import { test, expect } from './fixtures'
import { roundMinutes } from '../../app/kit/time'

test('timer cancellation and one save', async ({ page, t }) => {
	expect([0, 1, 59, 60, 61, 89, 90].map(roundMinutes)).toEqual([0, 1, 1, 1, 1, 1, 2])
	await page.clock.install({ time: new Date('2026-12-23T09:00:00Z') })
	await page.goto('/ui-kit#time')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await page.clock.pauseAt(new Date('2026-12-23T09:00:15Z'))
	await t('start').click()
	await page.clock.fastForward(90500)
	await t('stop').click()
	await expect(t('log-minutes')).toHaveValue('02')
	await page.keyboard.press('Escape')
	await expect(t('timer')).toContainText('00:01:30')
	await t('stop').click()
	await t('log-minutes').fill('03')

	await t('log-save').evaluate((el) => {
		const button = el as HTMLButtonElement

		button.click()
		button.click()
	})

	await expect(t('today')).toContainText('5:18')
	await expect(t('timer')).toContainText('00:00:00')
})

test('paused seconds do not count', async ({ page, t }) => {
	await page.clock.install()
	await page.goto('/ui-kit#time')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('start').click()
	await page.clock.fastForward(10000)
	await t('pause').click()

	const saved = await t('timer').innerText()

	await page.clock.fastForward(60000)
	await expect(t('timer')).toHaveText(saved)
	await t('start').click()
	await page.clock.fastForward(10000)
	await expect(t('timer')).toContainText('00:00:20')
})

test('manual time is independent', async ({ page, t }) => {
	await page.goto('/ui-kit#time')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('start').click()
	await t('time-dialog').click()
	await t('log-minutes').fill('12')
	await expect(t('log-save')).toBeDisabled()
	await page.locator('dialog[open]').getByRole('combobox', { name: 'Задача' }).click()
	await page.getByRole('option').first().click()
	await t('log-save').click()
	await expect(t('timer')).toHaveAttribute('data-state', 'Running')
	await expect(t('today')).toContainText('5:27')
})
