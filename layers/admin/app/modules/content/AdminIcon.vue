<script setup lang="ts">
withDefaults(defineProps<{ name: string, size?: number }>(), { size: 18 })

const paths: Record<string, string> = {
	'collapse': 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18m8-12-3 3 3 3',
	'expand': 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM9 3v18m5-12 3 3-3 3',
	'backups': 'M3 6C3 1 21 1 21 6S3 11 3 6M3 6v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
	'plus': 'M12 5v14M5 12h14',
	'search': 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
	'edit': 'm15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1Z',
	'trash': 'M3 6h18M9 6V3h6v3m-10 0 1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14m-9 4v7m4-7v7',
	'chevron-left': 'm15 6-6 6 6 6',
	'chevron-right': 'm9 6 6 6-6 6',
	'chevron-down': 'm6 9 6 6 6-6',
	'chevron-up': 'm6 15 6-6 6 6',
	'arrow-up': 'M12 20V4m-6 6 6-6 6 6',
	'arrow-down': 'M12 4v16m-6-6 6 6 6-6',
	'arrow-left': 'M20 12H4m6-6-6 6 6 6',
	'arrow-right': 'M4 12h16m-6-6 6 6-6 6',
	'x': 'M6 6l12 12M6 18 18 6',
	'external': 'M14 4h6v6m0-6L10 14M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
	'image':
		'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-5 5 5M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
	'check': 'm4 12 5 5L20 6',
	'filter':
		'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM13 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
	'calendar': 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-3v6m8-6v6M3 11h18',
	'upload': 'M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
	'download': 'M12 3v13m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
	'news': 'M4 20a2 2 0 0 1-2-2V7h4m-2 13h16a2 2 0 0 0 2-2V4H6v14a2 2 0 0 1-2 2Zm6-12h3v3h-3zm6 0h2m-2 3h2m-8 4h8',
	'pages': 'M6 3h8l5 5v13H5V3h1Zm8 0v6h5m-10 4h6m-6 4h5',
	'content': 'M3 5h5v15H3zm6-2h4v17H9zm5 3 4-1 4 14-4 1zM4 9h3m2 7h4',
	'estate': 'M2 21h20M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17m0-13h5v13M8 7h3m-3 4h3m-3 4h3m7-3v1m0 3v1',
	'leads': 'M3 5h18v14H3zM3 6l9 7 9-7',
	'changes': 'M3 11a9 9 0 1 1 2 7M3 5v6h5m4-4v5l3 2',
	'users':
		'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1m1-16a4 4 0 0 1 0 8m1 3a4 4 0 0 1 4 4v1',
	'roles': 'M12 2c2 2 6 3 8 3v6q0 7-8 11-8-4-8-11V5q4 0 8-3Zm-3 10 2 2 4-4',
	'home': 'm3 10 9-7 9 7v10H3zM10 20v-7h4v7',
	'logout': 'M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m0-8h11m-5-5 5 5-5 5',
	'menu': 'M3 5h18M3 12h18M3 19h18',
	'moon': 'M20.8 14.2a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
	'sun': 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
}
</script>

<template>
	<svg
		:width="size"
		:height="size"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
		focusable="false"
		style="flex-shrink: 0"
	>
		<g
			v-if="name === 'more'"
			stroke="none"
			fill="currentColor"
		>
			<circle
				v-for="cx in [5, 12, 19]"
				:key="cx"
				:cx="cx"
				cy="12"
				r="1.8"
			/>
		</g>
		<path
			v-else
			:d="paths[name]"
		/>
	</svg>
</template>
