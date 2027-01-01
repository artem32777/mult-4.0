<script setup lang="ts">
import ProgressList from '~/sections/Construction/components/ProgressList.vue'

defineProps<{ title: string }>()
</script>

<template>
	<main class="listing">
		<h1>{{ title }}</h1>
		<ProgressList />
	</main>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.listing { @include shared.listing; }
</style>
