<script setup lang="ts">
import type { SerializableHead } from 'unhead/types'
import { RequestNames } from '~/config/constants'
import { computed } from 'vue'
import { useRoute } from '~/common/utils/router'
import { useHead } from '#imports'
import { useApiFetch } from '~/common/composables/useApiFetch'

interface PageData {
	seo?: SerializableHead
}

const route = useRoute()

const { data } = await useApiFetch<PageData>('/pages/resolve', {
	key: computed(() => `${RequestNames.CmsPage}:${route.path}`),
	query: computed(() => ({ path: route.path })),
	watch: [() => route.path],
})

useHead(() => data.value?.seo ?? {})
</script>

<template>
	<div class="layout">
		<slot />
	</div>
</template>

<style scoped lang="scss">
.layout {
	@include dvh(min-height, 100);
	width: 100%;
}
</style>
