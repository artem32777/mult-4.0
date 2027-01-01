<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { Swiper } from 'swiper'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import { shallowRef, ref } from 'vue'
import Button from '~/common/components/ui/Button/Button.vue'
import { iconNames } from '~/modules/svg-icon'

defineProps<{ images: string[], title: string }>()
const swiper = shallowRef<Swiper>()
const index = ref(0)
</script>

<template>
	<div class="gallery">
		<Carousel
			class="gallery__carousel"
			:slides="images"
			:options="{ rewind: true, navigation: false, pagination: false }"
			@swiper="swiper = $event"
			@slide-change="index = $event"
		>
			<template #slides="{ slide }">
				<Media
					class="gallery__image"
					:src="slide"
					:alt="title"
				/>
			</template>
		</Carousel>
		<div class="gallery__controls">
			<Button
				aria-label="Предыдущее фото"
				variant="secondary"
				:icon-left="iconNames['chevron-left']"
				@click="swiper?.slidePrev()"
			/>
			<span>{{ index + 1 }} / {{ images.length }}</span>
			<Button
				aria-label="Следующее фото"
				variant="secondary"
				:icon-left="iconNames['chevron-right']"
				@click="swiper?.slideNext()"
			/>
		</div>
	</div>
</template>

<style scoped lang="scss">
.gallery__carousel { position: relative; height: auto; aspect-ratio: 1.75; max-height: 68vh; border-radius: 8px; }
.gallery__image { display: block; width: 100%; height: 100%; object-fit: cover; }
.gallery__controls { display: flex; gap: 16px; justify-content: center; align-items: center; margin-top: 16px; }
</style>
