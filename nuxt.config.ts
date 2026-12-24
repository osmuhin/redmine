import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	vite: {
		plugins: [
			tailwindcss()
		]
	},
	css: [
		'~/assets/css/tailwind.css',
		'~/assets/css/ui.scss'
	],
	devServer: {
		host: '0.0.0.0'
	},
	app: {
		rootId: 'app',
		buildAssetsDir: process.env.NODE_ENV === 'production' ? '/assets/' : void 0
	},
})
