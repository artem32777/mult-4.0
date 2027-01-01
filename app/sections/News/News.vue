<script setup lang="ts">
import NewsList from './components/NewsList.vue'

defineProps<{ title: string }>()
</script>

<template>
	<main class="listing">
		<h1>{{ title }}</h1>
		<NewsList />
	</main>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.listing { @include shared.listing; }
</style>
