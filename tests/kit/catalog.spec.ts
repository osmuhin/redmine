import { test, expect } from './fixtures'

test('catalog SSR defaults', async ({ page, t }) => {
	await page.goto('/')
	await expect(page.locator('body')).toContainText('Hello world')
	await page.goto('/ui-kit#forms')
	await page.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)

	const sections = ['foundations', 'controls', 'issues', 'forms', 'time']
	const links = page.locator('nav[aria-label=Разделы] a[href^="#"]')

	expect(await links.evaluateAll((items) => items.map((item) => item.getAttribute('href')))).toEqual(
		sections.map((id) => '#' + id)
	)

	expect(
		await page.locator('.kit-content > section').evaluateAll((items) => items.map((item) => item.id))
	).toEqual(sections)

	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
	await expect(page.locator('link[as=font]')).toHaveCount(1)
	await expect(page.locator('link[as=font]')).toHaveAttribute('href', /inter-latin-normal/)
	await expect(page.locator('[data-swatch]')).toHaveCount(18)
	await expect(page.locator('[data-type]')).toHaveCount(12)
})
