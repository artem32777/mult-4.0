<script setup lang="ts">
import { computed } from 'vue'
import { createError, useHead } from '#imports'
import type { PageResponse } from '~~/types/Page/PageResponse.ts'
import PageSections from '~/common/components/PageSections.vue'
import Cookie from '~/common/components/cookie/Cookie.vue'
import { useRoute } from '~/common/utils/router'
import { useApiFetch } from '~/common/composables/useApiFetch'
import { RequestNames } from '~/config/constants'

const route = useRoute()
const path = computed(() => route.matched.at(-1)?.aliasOf?.path ?? (route.path.replace(/\/+$/, '') || '/'))
const { data, error } = await useApiFetch<PageResponse>('/pages/resolve', {
	key: computed(() => `${RequestNames.CmsPage}:${path.value}`),
	watch: [path],
	query: computed(() => ({ path: path.value })),
})

if (error.value) throw createError({ statusCode: error.value.statusCode ?? 500, message: 'Не удалось открыть страницу' })

useHead(() => {
	const head = data.value?.head
	if (!head) return {}

	return {
		title: head.title,
		htmlAttrs: { lang: head.lang, class: 'radius-3' },
		meta: [
			{ property: 'og:title', content: head.title },
			...(head.description
				? [
						{ name: 'description', content: head.description },
						{ property: 'og:description', content: head.description },
					]
				: []),
			...(head.robots ? [{ name: 'robots', content: head.robots }] : []),
			...(head.image ? [{ property: 'og:image', content: head.image }] : []),
		],
		link: head.canonical ? [{ rel: 'canonical', href: head.canonical }] : [],
	}
})
</script>

<template>
	<div class="layout">
		<PageSections :sections="data?.sections ?? []" />
		<Cookie />
	</div>
</template>

<style scoped lang="scss">
.layout {
	--gutter: max(5.555vw, (100vw - 1600px) / 2);
	--birch: #97cfa4;
	--heading: clamp(32px, 4vw, 72px);
	--section-gap: clamp(52px, 7vw, 128px);
	--home-inset: 11.11vw;
	--home-title: clamp(32px, 3.1vw, 92px);
	--blue: #46618f;
	font-size: 16px;
	line-height: 1.45;
	@media (max-width: $md) { --home-inset: 5.55vw; }
}

:global(:where(.layout > section)) {
	font-size: clamp(16px, 1.15vw, 32px);
	color: #20251e;
}
</style>
