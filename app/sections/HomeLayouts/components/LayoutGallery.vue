<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { Swiper } from 'swiper'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import { ref, shallowRef } from 'vue'
import { useFullscreen, useIntersectionObserver } from '@vueuse/core'
import Button from '~/common/components/ui/Button/Button.vue'
import { ApartmentTour, type Tour } from '~/modules/tour'
import Bullets from '~/common/components/ui/Bullets/Bullets.vue'
import { iconNames } from '~/modules/svg-icon'

defineProps<{ title: string, images: string[], tour: Tour['uid'] }>()
const slide = ref(0)
const dialog = ref<HTMLDialogElement>()
const swiper = shallowRef<Swiper>()
const preview = shallowRef<Swiper>()
const previewOpen = ref(false)
const options = { navigation: false, pagination: false, rewind: true }

function openPreview() {
	dialog.value?.showModal()
	previewOpen.value = true
}

const stage = ref<HTMLElement>()
const { toggle, isFullscreen, isSupported } = useFullscreen(stage)
const started = ref(false)
const { stop } = useIntersectionObserver(stage, ([entry]) => {
	if (entry?.isIntersecting) {
		started.value = true
		stop()
	}
}, { rootMargin: '800px 0px' })
const tourReady = ref(false)
</script>

<template>
	<div
		class="plans"
		role="group"
		:aria-label="title"
	>
		<div
			ref="stage"
			class="plans__stage"
		>
			<Carousel
				class="plans__carousel"
				:slides="[null, ...images]"
				:options="options"
				@swiper="swiper = $event"
				@slide-change="slide = $event"
			>
				<template #slides="{ slide: image, index }">
					<div
						v-if="index === 0"
						class="plans__widget"
					>
						<ApartmentTour
							v-if="started"
							:uid="tour"
							:title="title"
							@ready="tourReady = $event"
						/>
					</div>
					<button
						v-else-if="image"
						class="plans__open"
						:aria-label="'Увеличить планировку · ' + title"
						@click="openPreview"
					>
						<Media
							class="plans__image"
							:src="image"
							:alt="title"
						/>
					</button>
				</template>
			</Carousel>
			<Button
				v-if="slide"
				class="plans__expand"
				variant="secondary"
				aria-label="На весь экран"
				:icon-left="iconNames['expand-01']"
				@click="openPreview"
			/>
			<Button
				v-else-if="tourReady && isSupported"
				class="plans__fullscreen"
				variant="secondary"
				:aria-label="isFullscreen ? 'Свернуть тур' : 'Тур на весь экран'"
				:icon-left="isFullscreen ? iconNames['x-close'] : iconNames['expand-01']"
				@click="toggle()"
			/>
			<Button
				class="plans__previous"
				aria-label="Предыдущий слайд"
				:icon-left="iconNames['arrow-left']"
				@click="swiper?.slidePrev()"
			/>
			<Button
				class="plans__next"
				aria-label="Следующий слайд"
				:icon-left="iconNames['arrow-right']"
				@click="swiper?.slideNext()"
			/>
		</div>
		<Bullets
			:model-value="slide"
			size="big"
			:bullets-length="images.length + 1"
			@update:model-value="swiper?.slideTo($event)"
		/>
		<dialog
			ref="dialog"
			class="plans__dialog"
			:aria-label="title"
			@keydown.left.prevent="preview?.slidePrev()"
			@keydown.right.prevent="preview?.slideNext()"
			@close="previewOpen = false"
		>
			<Carousel
				v-if="previewOpen"
				class="plans__carousel"
				:slides="images"
				:options="{ ...options, initialSlide: slide - 1 }"
				@swiper="preview = $event"
				@slide-change="swiper?.slideTo($event + 1, 0)"
			>
				<template #slides="{ slide: image }">
					<Media
						class="plans__large"
						:src="image"
						:alt="title"
					/>
				</template>
			</Carousel>
			<Button
				class="plans__close"
				aria-label="Закрыть"
				:icon-left="iconNames['x-close']"
				@click="dialog?.close()"
			/>
			<Button
				class="plans__back"
				aria-label="Предыдущая планировка"
				:icon-left="iconNames['arrow-left']"
				@click="preview?.slidePrev()"
			/>
			<Button
				class="plans__forward"
				aria-label="Следующая планировка"
				:icon-left="iconNames['arrow-right']"
				@click="preview?.slideNext()"
			/>
		</dialog>
	</div>
</template>

<style scoped lang="scss">
.plans { width: 100%; display: grid; justify-items: center; row-gap: 4px;
	@media (max-width: 1279px) { row-gap: 25px; padding-bottom: 17px; }
}
.plans__stage {
	position: relative;
	width: 100%;
	display: grid;
	place-items: center;
	height: 20.625vw;
	&:fullscreen {
		background: white;
		.plans__previous, .plans__next { display: none; }
		.plans__fullscreen { right: 6px; top: 54px; }
	}
	@media (max-width: 1279px) { height: 330px; }
	@media (max-width: 669px) { height: 314px; }
}
.plans__carousel { z-index: 0; }
.plans__dialog .plans__carousel { position: relative; }
.plans__widget, .plans__open { width: 100%; height: 100%; position: absolute; inset: 0; }
.plans__image { width: 100%; height: 100%; object-fit: contain; }
.plans__previous, .plans__next {
	position: absolute;
	top: 50%;
	transform: translateY(-50%);
}
.plans__previous {
	right: calc(100% + .45vw);
	@media (max-width: 1279px) { left: 0; right: auto; top: calc(100% + 28px); }
}
.plans__next {
	left: calc(100% + .45vw);
	@media (max-width: 1279px) { right: 0; left: auto; top: calc(100% + 28px); }
}
.plans__fullscreen {
	position: absolute;
	top: 4px;
	right: calc(-40px - .45vw);
	@media (max-width: 1279px) { right: 6px; top: 54px; }
}
.plans__expand { position: absolute; right: 0; top: 4px; }
.plans__dialog { margin: auto; width: 100vw; height: 100dvh; max-width: none; max-height: none; padding: 48px; }
.plans__large { width: 100%; height: 100%; object-fit: contain; }
.plans__close { position: absolute; right: 12px; top: 12px; }
.plans__back, .plans__forward { position: absolute; top: 50%; transform: translateY(-50%); }
.plans__back { left: 6px; }
.plans__forward { right: 6px; }
</style>
