import { test, expect } from './fixtures'

test.beforeEach(async ({ page }) => {
	await page.goto('/ui-kit')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	await page.evaluate(() => {
		document.addEventListener('animationstart', (event) => {
			if (event.target instanceof HTMLElement && event.target.matches('.ui-clickable')) {
				event.target.dataset.releases = String(Number(event.target.dataset.releases ?? 0) + 1)
			}
		})

		document.addEventListener('transitionrun', (event) => {
			if (event.target instanceof HTMLDialogElement) {
				const phase = event.target.hasAttribute('inert') ? 'exit' : 'enter'
				const motion = event.pseudoElement || event.propertyName

				document.body.dataset[phase] = (document.body.dataset[phase] ?? '') + motion + ' '
			}
		})
	})
})

test('press, quick release and keyboard activation animate once per click', async ({ page, t }) => {
	const save = t('save')

	await save.hover()
	await page.mouse.down()
	await expect(save).toHaveCSS('scale', '0.95', { timeout: 800 })
	await page.mouse.up()
	await expect(save).toHaveAttribute('data-releases', '1')
	await expect(save).toHaveCSS('scale', 'none')
	await save.click()
	await expect(save).toHaveAttribute('data-releases', '2')
	await save.press('Enter')
	await expect(save).toHaveAttribute('data-releases', '3')
	await expect(t('click-count')).toHaveText('3')

	const sample = t('buttons').locator('[data-sample]').first()

	await sample.click()
	await expect(sample).toHaveAttribute('data-releases', '1')
	await expect(t('click-count')).toHaveText('4')
	await expect(t('buttons').locator('[data-sample]:disabled')).toHaveCount(5)
})

test('dialog and backdrop animate on entry and dismissal', async ({ page, t }) => {
	await t('open-modal').click()

	const body = page.locator('body')
	const dialog = page.locator('dialog[open]')

	await expect(body).toHaveAttribute('data-enter', /scale/, { timeout: 1200 })
	await expect(body).toHaveAttribute('data-enter', /opacity/)
	await expect(body).toHaveAttribute('data-enter', /::backdrop/)
	await expect(dialog).toHaveCSS('opacity', '1')
	await page.keyboard.press('Escape')
	await expect(body).toHaveAttribute('data-exit', /opacity/)
	await expect(body).toHaveAttribute('data-exit', /::backdrop/)
	await expect(dialog).toHaveCount(0)
	await expect(t('open-modal')).toBeFocused()
})

test('reduced motion skips button and dialog animations', async ({ page, t }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' })
	await t('save').hover()
	await page.mouse.down()
	await expect(t('save')).toHaveCSS('transform', 'none', { timeout: 800 })
	await expect(t('save')).toHaveCSS('scale', 'none')
	await page.mouse.up()
	await t('open-modal').click()
	await expect(page.locator('dialog[open]')).toBeVisible()
	await page.mouse.click(10, 10)
	await expect(t('open-modal')).toBeFocused()
	await expect(page.locator('body')).not.toHaveAttribute('data-enter')
	await expect(page.locator('body')).not.toHaveAttribute('data-exit')
	await expect(t('save')).not.toHaveAttribute('data-releases')
})

test.describe('touch', () => {
	test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

	test('a tap activates once and closing keeps focus on the opener', async ({ page, t }) => {
		await t('save').tap()
		await expect(t('save')).toHaveAttribute('data-releases', '1')
		await expect(t('click-count')).toHaveText('1')
		await t('blocked-link').tap({ force: true })
		await expect(t('blocked-link')).not.toHaveAttribute('data-releases')

		await t('open-modal').tap()
		await expect(page.locator('dialog[open]')).toHaveCSS('opacity', '1')
		await page.getByRole('button', { name: 'Закрыть', exact: true }).tap()
		await expect(page.locator('dialog[open]')).toHaveCount(0)
		await expect(t('open-modal')).toBeFocused()
	})
})
