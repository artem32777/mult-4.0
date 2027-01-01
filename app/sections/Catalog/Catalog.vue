<script setup lang="ts">
import FlatCatalog from '~/modules/premises/components/FlatCatalog.vue'

defineProps<{ title: string, favorites?: boolean }>()
</script>

<template>
	<main class="listing">
		<h1>{{ title }}</h1>
		<FlatCatalog :favorites="favorites" />
	</main>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.listing { @include shared.listing; }
</style>
