import { test, expect } from './fixtures'
import { compile } from 'tailwindcss'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

test('desktop boundaries', async ({ page }, testInfo) => {
	await page.goto('/')

	const screen = page.getByTestId('screen')

	await expect(screen).toBeVisible()

	const compiler = await compile(
		readFileSync('app/assets/css/breakpoints.css', 'utf8') + '\n@tailwind utilities;'
	)

	const classes = ['', '3xl:', '2xl:', 'xl:', 'lg:', 'md:', 'sm:', 'xs:'].map(
		(p, i) => p + '[--screen-index:' + i + ']'
	)

	await page.addStyleTag({ content: compiler.build(classes) })
	await page.evaluate(() => document.body.appendChild(document.createElement('kit-probe')))

	const probe = page.locator('kit-probe')
	const file = testInfo.outputPath('probe.vue')

	writeFileSync(file, '<template><i class="' + classes.toReversed().join(' ') + '"/></template>')
	execFileSync(process.execPath, ['format-client.mjs', file])

	const formatted = readFileSync(file, 'utf8')
		.match(/class="([^"]+)"/)![1]!
		.split(' ')

	expect(formatted.toSorted()).toEqual(classes.toSorted())

	for (const order of [classes, classes.toReversed(), formatted]) {
		await probe.evaluate((el, c) => {
			el.classList.remove(...c)
			el.classList.add(...c)
		}, order)

		const limits = [1600, 1536, 1280, 1024, 768, 640, 368]
		const labels = ['base', '3xl', '2xl', 'xl', 'lg', 'md', 'sm', 'xs']

		for (const n of limits)
			for (const width of [n - 1, n, n + 1]) {
				await page.setViewportSize({ width, height: 800 })

				const i = limits.filter((x) => width <= x).length

				await expect(page.locator('[data-testid=screen] span:visible')).toHaveText([labels[i]])
				await expect(probe).toHaveCSS('--screen-index', String(i))
			}
	}

	await page.emulateMedia({ media: 'print' })
	await expect(screen).toBeHidden()
})
