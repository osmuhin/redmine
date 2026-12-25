import { test as base, expect } from '@playwright/test'

export const test = base.extend<{ checkPage: void; t: (id: string) => import('@playwright/test').Locator }>({
	t: async ({ page }, use) => {
		await use((id) => page.getByTestId(id))
	},
	checkPage: [
		async ({ page, baseURL }, use) => {
			const errors: string[] = []

			page.on('pageerror', (err) => errors.push(err.message))

			page.on('console', (msg) => {
				if (/hydration.*mismatch/i.test(msg.text())) errors.push(msg.text())
			})

			if (process.env.KIT_PROD)
				page.on('request', (request) => {
					if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== baseURL)
						errors.push(request.url())
				})

			await use()
			expect(errors).toEqual([])
		},
		{ auto: true }
	]
})

export { expect }
