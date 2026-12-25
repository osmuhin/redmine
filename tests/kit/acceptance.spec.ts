import { readFileSync } from 'node:fs'
import { test, expect } from './fixtures'

test('production and full reset', async ({ page, t }) => {
	await page.goto('/ui-kit#time')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('rounded').click()
	await t('glare').click()
	await t('plus-30').click()
	await expect(t('today')).toContainText('5:45')
	await t('start').click()
	await t('reset').click()
	await expect(t('timer')).toContainText('00:00:00')
	await expect(t('today')).toContainText('5:15')
	await expect(page.locator('html')).toHaveAttribute('data-rounded', 'false')
	await expect(page.locator('html')).toHaveAttribute('data-glare', 'true')
	await expect(page.locator('link[as=font]')).toHaveCount(1)

	if (process.env.KIT_PROD) await expect(t('screen')).toHaveCount(0)

	await expect(page.locator('dialog[open]')).toHaveCount(0)
})

const inventory = readFileSync('docs/superpowers/plans/2026-12-25-redmine-ui-kit-coverage.csv', 'utf8')
	.trim()
	.split('\n')
	.slice(1)
	.map((row) => row.split(','))

for (const width of [1440, 390])
	test.describe('viewport ' + width, () => {
		test.use({ viewport: { width, height: 900 }, hasTouch: width === 390 })

		test('coverage and settings', async ({ page, t }) => {
			expect(new Set(inventory.map((cols) => cols.slice(4, 6).join('/'))).size).toBe(134)
			await page.goto('/ui-kit#time')
			await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
			await page.evaluate(() => document.fonts.ready)

			const toggle = async (id: string) => (width === 390 ? t(id).tap() : t(id).press('Space'))

			for (const rounded of [false, true]) {
				if (rounded) await toggle('rounded')

				for (const glare of [true, false]) {
					if (!glare) await toggle('glare')

					await expect(page.locator('html')).toHaveAttribute('data-glare', String(glare))
					await expect(page.locator('html')).toHaveAttribute('data-rounded', String(rounded))

					for (const demo of new Set(
						inventory.filter((cols) => cols[3] === String(rounded)).map((cols) => cols[2]!)
					))
						await expect(t(demo)).toBeVisible()

					expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
				}

				await toggle('glare')
			}

			await t('plus-30').click()
			await page.reload()
			await expect(t('today')).toContainText('5:15')
			await expect(page).toHaveURL(/#time$/)
			await expect(page.locator('html')).toHaveAttribute('data-rounded', 'false')
		})
	})

test('filters and watchers', async ({ page, t }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
	await t('filters').getByRole('button', { name: 'Очистить' }).click()
	await expect(t('filters').getByRole('combobox').first()).toHaveText('Не выбрано')
	await t('watchers').getByText('Добавить').click()
	await t('watchers').getByRole('combobox').click()
	await t('watchers').getByRole('option').click()
	await expect(t('watchers').getByText('Добавить')).toBeDisabled()
	await t('watchers').getByRole('button', { name: 'Убрать Иван' }).click()
	await expect(t('watchers').getByText('Добавить')).toBeEnabled()
})
