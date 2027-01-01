import { readdirSync } from 'node:fs'
import { createResolver } from 'nuxt/kit'
import type { NuxtConfig } from 'nuxt/schema'
import { defineNuxtConfig } from 'nuxt/config'

const { resolve } = createResolver(import.meta.url)

// https://nuxt.com/docs/api/configuration/nuxt-config
export const baseNuxtConfig = {
	dir: {
		layouts: 'config/layouts',
		middleware: 'config/middleware',
		plugins: 'config/plugins',
	},

	components: false,

	imports: {
		autoImport: false,
		scan: false,
	},

	pages: {
		pattern: [
			'**/*.vue',
			'!**/_components/**',
			'!**/_sections/**',
			...(process.env.NODE_ENV === 'production' ? ['!**/_*.vue', '!**/_*/**'] : []),
		],
	},
} satisfies NuxtConfig

export default defineNuxtConfig({
	...baseNuxtConfig,

	modules: [
		'@nuxt/eslint',
		// '@nuxt/hints',
		'@nuxtjs/device',
		'nuxt-typed-router',
		'reka-ui/nuxt',
		resolve('./app/modules/svg-icon/build-icons'),
		'vue-sonner/nuxt',
		'@pinia/nuxt',
		'@vueuse/nuxt',
	],

	devtools: { enabled: process.env.MULT_ADMIN_PREVIEW !== '1' },

	css: [resolve('./app/config/styles/index.scss')],

	runtimeConfig: {
		public: {
			API_URL: '',
			YANDEX_MAPS_API_KEY: '',
		},
	},

	routeRules: {
		'/akcii': { redirect: '/news?category=promo' },
		'/novosti': { redirect: '/news?category=news' },
		'/parkingi': { redirect: '/search?type=parking' },
		'/kladovki': { redirect: '/search?type=storage' },
		'/kommerciia': { redirect: '/search?type=commercial' },
		'/kommerciya': { redirect: '/search?type=commercial' },
		'/parking-3d': { redirect: '/visual?selector=5' },
		'/kladovki-3d': { redirect: '/visual?selector=7' },
		'/kommerciia-3d': { redirect: '/visual?selector=8' },
		'/admin': { ssr: false },
		'/admin/**': { ssr: false },
		'/auth/**': { ssr: false },
	},

	compatibilityDate: '2026-07-27',

	nitro: {
		// На Windows Nitro не всегда может создать симлинки для разных версий devtools-api и hookable.
		externals: {
			// Формы используют Zod 3, Better Auth — Zod 4. Сохраняем обе версии без симлинков.
			inline: ['vee-validate', '@vee-validate/zod', '@vue/devtools-api', '@vue/devtools-kit',
				'better-auth', '@better-auth', 'better-call', 'zod'],
		},
		routeRules: {
			// '/api/*': { cache: { maxAge: 60 * 60 } },
		},
	},

	vite: {
		optimizeDeps: { include: ['vee-validate', '@vee-validate/zod'] },
		server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.dump', '**/*.dump.part', '**/.data/backups/**'] } },
		css: {
			preprocessorOptions: {
				scss: {
					additionalData: (content: string) => `${getSharedScssAdditionalData()}\n${content}`,
				},
			},
		},
		environments: {
			ssr: {
				build: {
					rollupOptions: { external: [/\/unctx\/dist\/index\.mjs$/] },
				},
			},
		},
	},

	typescript: {
		typeCheck: true,
	},

	eslint: {
		config: {
			typescript: true,
			stylistic: {
				indent: 'tab',
				semi: false,
				quotes: 'single',
				commaDangle: 'always-multiline',
				braceStyle: '1tbs',
			},
		},
	},

	svgIcons: {
		iconsDir: resolve('./app/modules/svg-icon/icon-source'),
		runtimeIconNamesPath: resolve('./app/modules/svg-icon/runtime/iconNames.ts'),
		rootGroupTitle: 'Корень',
		recursive: true,
	},

	vueSonner: { css: false },
})

export function getSharedScssAdditionalData() {
	return [
		'app/config/styles/shared',
		'app/common/mixins',
	]
		.flatMap(directory => readdirSync(resolve(directory), { withFileTypes: true })
			.filter(file => file.isFile() && file.name.endsWith('.scss'))
			.map(file => `@use "~~/${directory}/${file.name}" as *;`))
		.join('\n')
}
