import { test, expect } from './fixtures'

test('leap day survives timezones', async ({ browser }, testInfo) => {
	for (const timezoneId of ['America/Los_Angeles', 'Pacific/Kiritimati']) {
		const p = await browser.newPage({ timezoneId, baseURL: testInfo.project.use.baseURL })

		await p.goto('/ui-kit#forms')
		await p.waitForFunction(() => '__vue_app__' in document.getElementById('app')!)
		await p.getByTestId('date').click()
		await p.getByTestId('next-month').click()
		await p.getByTestId('2024-02-29').click()
		await expect(p.getByTestId('date')).toHaveValue('29.02.2024')
		await p.getByTestId('date-clear').click()
		await expect(p.getByTestId('date')).toHaveValue('')
		await p.close()
	}
})
