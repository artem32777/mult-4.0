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

	vite: {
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

	css: [resolve('./app/config/styles/index.scss')],

	plugins: [resolve('./app/modules/animation/plugins/gsap.client')],

	svgIcons: {
		iconsDir: resolve('./app/modules/svg-icon/icon-source'),
		runtimeIconNamesPath: resolve('./app/modules/svg-icon/runtime/iconNames.ts'),
		rootGroupTitle: 'Корень',
		recursive: true,
	},

	vueSonner: { css: false },

	devtools: { enabled: true },

	runtimeConfig: {
		public: {
			API_URL: '',
		},
	},

	compatibilityDate: '2026-07-27',

	nitro: {
		routeRules: {
			'/': { prerender: true },
			// '/api/*': { cache: { maxAge: 60 * 60 } },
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
