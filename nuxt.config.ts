import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	vite: {
		plugins: [tailwindcss()]
	},
	css: ['~/assets/css/main.css'],
	devServer: {
		host: '0.0.0.0'
	},
	app: {
		rootId: 'app'
	},
	icon: { provider: 'server', fallbackToApi: false, serverBundle: { collections: ['heroicons'] } },
	modules: ['@nuxt/icon']
})
