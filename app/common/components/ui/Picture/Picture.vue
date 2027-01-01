<script setup lang="ts">
import type { PictureProps } from './Picture.types'
import Img from '../Img/Img.vue'

const { srcSet, ...imgProps } = defineProps<PictureProps>()
</script>

<template>
	<picture class="picture">
		<source
			v-for="item in srcSet"
			:key="item.width"
			:srcset="item.src"
			:media="`(${item.type}-width: ${item.width}px)`"
		>
		<Img v-bind="imgProps" />
	</picture>
</template>

<style scoped lang="scss">
.picture {
	display: block;
	width: 100%;
	object-fit: cover;

	> img {
		display: block;
		object-fit: inherit;
		border-radius: inherit;
		max-height: inherit;
	}
}
</style>
