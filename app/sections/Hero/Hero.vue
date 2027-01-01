<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { Swiper } from 'swiper'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import { ref, shallowRef } from 'vue'
import Bullets from '~/common/components/ui/Bullets/Bullets.vue'
import type { MediaProps } from '~/common/components/ui/Media/Media.types'
import { iconNames } from '~/modules/svg-icon'
import Button from '~/common/components/ui/Button/Button.vue'
import type { Tour } from '~/modules/tour'

defineProps<{
	tour: Tour
	title: string
	slides: MediaProps[]
}>()
const emit = defineEmits<{ tour: [value: Tour] }>()

const swiper = shallowRef<Swiper>()
const activeSlide = ref(0)
const pagination = ref<HTMLElement>()

function initSwiper(instance: Swiper) {
	swiper.value = instance
	instance.on('autoplayTimeLeft', (_, __, remaining) => {
		pagination.value?.style.setProperty('--progress', String(1 - remaining))
	})
}

function updateSlide(index: number) {
	activeSlide.value = index
	pagination.value?.style.setProperty('--progress', '0')
}
</script>

<template>
	<section
		id="gallery"
		class="hero"
		@mouseenter="swiper?.autoplay.stop()"
		@mouseleave="swiper?.autoplay.start()"
	>
		<Carousel
			class="hero__carousel"
			:slides="slides"
			:options="{
				rewind: true,
				navigation: false,
				pagination: false,
				autoplay: { delay: 10000, disableOnInteraction: false },
			}"
			@swiper="initSwiper"
			@slide-change="updateSlide"
		>
			<template #slides="{ slide }">
				<Media
					v-bind="slide"
					class="hero__media"
				/>
			</template>
		</Carousel>
		<h1 class="hero__title">
			{{ title }}
		</h1>
		<div class="hero__tags">
			<span class="hero__tag"><strong>До центра</strong> 15</span>
			<span class="hero__tag"><strong>Горьковская</strong> 8 мин.</span>
			<span class="hero__tag">Срок сдачи <strong>2кв. 2025</strong></span>
		</div>
		<button
			class="hero__tour"
			@click="emit('tour', tour)"
		>
			3D-тур по кварталу
		</button>
		<template v-if="slides.length > 1">
			<div class="hero__edge hero__edge--left">
				<Button
					variant="on-media"
					aria-label="Предыдущий слайд"
					:icon-left="iconNames['chevron-left']"
					@click="swiper?.slidePrev()"
				/>
			</div>
			<div class="hero__edge hero__edge--right">
				<Button
					variant="on-media"
					aria-label="Следующий слайд"
					:icon-left="iconNames['chevron-right']"
					@click="swiper?.slideNext()"
				/>
			</div>
			<div
				ref="pagination"
				class="hero__pagination"
			>
				<Bullets
					:model-value="activeSlide"
					:bullets-length="slides.length"
					@update:model-value="swiper?.slideTo($event)"
				/>
			</div>
		</template>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.hero__tour { @include shared.tour; margin-top: auto; z-index: 1; }
.hero {
	display: flex;
	position: relative;
	isolation: isolate;
	flex-direction: column;
	padding: 6vw 5.55vw 3vw;
	color: white;
	min-height: 100dvh;
	background: #233149;
	@media (max-width: $sm) { padding-block: 60px 30px; }
	&::after { content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none; background: linear-gradient(#0005, #0001 55%, #0009); }
}
.hero__carousel { z-index: -2; }
.hero__media { height: 100%; object-fit: cover; }
.hero__title, .hero__tags { pointer-events: none; }
.hero__title { font-size: var(--heading); font-weight: 700; }
.hero__tags { display: flex; flex-wrap: wrap; gap: 8px; max-width: 24em; margin: 24px 0; }
.hero__tag { padding: 8px 14px; background: #0006; border-radius: 32px; font-size: .9em; }
.hero__edge {
	position: absolute;
	inset-block: 0;
	width: max(64px, 6.25vw);
	display: grid;
	place-items: center;

	&--left { left: 0; }
	&--right { right: 0; }

	> button.button {
		width: clamp(44px, 2.5vw, 90px);
		border-radius: 50%;
		opacity: 0;
		transition: opacity .2s;
	}

	&:hover > button, > button:focus-visible { opacity: 1; }

	@media (hover: none) { display: none; }
}

.hero__pagination {
	position: relative;
	margin-top: clamp(16px, 1.5vw, 56px);

	:deep(.bullets) {
		display: flex;
		gap: clamp(6px, .5vw, 18px);
	}

	:deep(.bullets button) {
		flex: 1;
		height: 28px;
		background: transparent;
		opacity: 1;

		&::before {
			content: '';
			display: block;
			height: clamp(3px, .25vw, 9px);
			background: #fff9;
		}

		&[aria-current]::before {
			background: linear-gradient(to right, white calc(var(--progress, 0) * 100%), #fffc 0);
		}

		&:hover::before, &:focus-visible::before { background: white; }
	}
}
</style>
