<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ center: [number, number], zoom: number, points: string[], title: string }>()
const src = computed(() => {
	const params = new URLSearchParams({
		ll: props.center.join(','),
		z: String(props.zoom),
		pt: props.points.filter(point => /^-?[\d.]+,-?[\d.]+$/.test(point)).join('~'),
	})
	return 'https://yandex.ru/map-widget/v1/?' + params
})
</script>

<template>
	<iframe
		:src="src"
		:title="title"
		loading="lazy"
		allowfullscreen
	/>
</template>

<style scoped>
iframe { border: 0; width: 100%; }
</style>
