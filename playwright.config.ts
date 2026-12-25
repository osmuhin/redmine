import { defineConfig } from '@playwright/test'

const production = process.env.KIT_PROD === '1'
const port = production ? '43922' : '43921'
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
	testDir: 'tests/kit',
	testIgnore: production ? 'breakpoints.spec.ts' : [],
	use: { baseURL, actionTimeout: 4500 },
	workers: 3,
	webServer: {
		url: baseURL,
		reuseExistingServer: !production && process.env.KIT_REUSE === '1',
		command: production ? 'node .output/server/index.mjs' : 'pnpm dev --host 127.0.0.1 --port 43921',
		env: { HOST: '127.0.0.1', PORT: port }
	}
})
