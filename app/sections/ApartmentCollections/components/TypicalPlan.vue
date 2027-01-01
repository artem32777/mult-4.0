<script setup lang="ts">
import type { InternalApi } from 'nitropack/types'
import type { Swiper } from 'swiper'
import { computed, ref, shallowRef, watch } from 'vue'
import { useFullscreen } from '@vueuse/core'
import Bullets from '~/common/components/ui/Bullets/Bullets.vue'
import Button from '~/common/components/ui/Button/Button.vue'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import { iconNames } from '~/modules/svg-icon'
import { ApartmentTour } from '~/modules/tour'

const props = defineProps<{
	flat: InternalApi['/api/home']['get']['flats'][number]
	active: boolean
}>()

const tour = computed(() => 'planoplan' in props.flat ? props.flat.planoplan : undefined)
const stage = ref<HTMLElement>()
const tourReady = ref(false)
const { isSupported, isFullscreen, toggle } = useFullscreen(stage)
// Загружаем виджет при первом открытии слайда и сохраняем выбранный ракурс.
const started = ref(props.active)
watch(() => props.active, (active) => {
	if (active) started.value = true
})

const dialog = ref<HTMLDialogElement>()
const preview = shallowRef<Swiper>()
const current = ref(0)
const opened = ref(false)

function openPreview() {
	current.value = 0
	dialog.value?.showModal()
	opened.value = true
}
</script>

<template>
	<div
		ref="stage"
		class="typical-plan"
	>
		<template v-if="tour">
			<ApartmentTour
				v-if="started"
				:key="tour"
				:uid="tour"
				:title="flat.title"
				wait-for-plan
				@ready="tourReady = $event"
			>
				<template #fallback="{ retry }">
					<Media
						v-if="flat.images[0]"
						class="typical-plan__image"
						:src="flat.images[0]"
						:alt="flat.title"
					/>
					<Button
						class="typical-plan__retry"
						@click="retry"
					>
						Загрузить тур повторно
					</Button>
				</template>
			</ApartmentTour>
			<Button
				v-if="isSupported && (tourReady || isFullscreen)"
				class="typical-plan__expand"
				variant="secondary"
				:aria-label="isFullscreen ? 'Свернуть тур' : 'Тур на весь экран'"
				:icon-left="isFullscreen ? iconNames['x-close'] : iconNames['expand-01']"
				@click="toggle()"
			/>
		</template>
		<template v-else>
			<button
				class="typical-plan__layers"
				type="button"
				:aria-label="'Посмотреть планировки · ' + flat.title"
				@click="openPreview"
			>
				<Media
					v-for="image in flat.images"
					:key="image"
					class="typical-plan__image"
					:src="image"
					alt=""
				/>
			</button>
			<Button
				class="typical-plan__expand"
				variant="secondary"
				aria-label="Открыть планировку на весь экран"
				:icon-left="iconNames['expand-01']"
				@click="openPreview"
			/>
			<dialog
				ref="dialog"
				class="typical-plan__dialog swiper-no-swiping"
				:aria-label="flat.title"
				@keydown.left.prevent="preview?.slidePrev()"
				@keydown.right.prevent="preview?.slideNext()"
				@close="opened = false"
			>
				<Carousel
					v-if="opened"
					class="typical-plan__gallery"
					:slides="flat.images"
					:options="{ navigation: false, pagination: false, rewind: true, noSwiping: false }"
					@swiper="preview = $event"
					@slide-change="current = $event"
				>
					<template #slides="{ slide }">
						<Media
							class="typical-plan__image"
							:src="slide"
							:alt="flat.title"
						/>
					</template>
				</Carousel>
				<Bullets
					class="typical-plan__bullets"
					size="big"
					:model-value="current"
					:bullets-length="flat.images.length"
					@update:model-value="preview?.slideTo($event)"
				/>
				<Button
					class="typical-plan__close"
					aria-label="Закрыть"
					:icon-left="iconNames['x-close']"
					@click="dialog?.close()"
				/>
				<Button
					class="typical-plan__previous"
					aria-label="Предыдущая планировка"
					:icon-left="iconNames['arrow-left']"
					@click="preview?.slidePrev()"
				/>
				<Button
					class="typical-plan__next"
					aria-label="Следующая планировка"
					:icon-left="iconNames['arrow-right']"
					@click="preview?.slideNext()"
				/>
			</dialog>
		</template>
	</div>
</template>

<style scoped lang="scss">
.typical-plan, .typical-plan__layers {
	width: 100%;
	height: 100%;
}
.typical-plan:fullscreen {
	background: white;
	padding-right: calc(56 * var(--flat-unit));
}
.typical-plan__layers {
	display: grid;
	grid-template: 100% / 100%;
	cursor: zoom-in;
}
.typical-plan__image {
	grid-area: 1 / 1;
	width: 100%;
	height: 100%;
	min-height: 0;
	object-fit: contain;
}
.typical-plan__retry { position: absolute; bottom: 0; }
.typical-plan .typical-plan__expand {
	position: absolute;
	top: calc(8 * var(--flat-unit));
	right: calc(8 * var(--flat-unit));
	width: max(40px, 40 * var(--flat-unit));
	border-radius: 50%;
	border: 1px solid #d8ddd8;
	&:not(:hover) { background: white; }
	:deep(svg) { width: 40%; height: auto; }
}
.typical-plan__dialog {
	margin: auto;
	width: 100vw;
	height: 100dvh;
	max-width: none;
	max-height: none;
	padding: 48px 0;
}
.typical-plan__gallery {
	position: relative;
	isolation: isolate;
	:deep(.swiper-slide.carousel__slide) { height: 100%; }
}
.typical-plan__bullets {
	position: absolute;
	bottom: 24px;
	left: 50%;
	transform: translateX(-50%);
}
.typical-plan__close { position: absolute; right: 12px; top: 12px; }
.typical-plan__previous, .typical-plan__next {
	position: absolute;
	top: 50%;
	transform: translateY(-50%);
}
.typical-plan__previous { left: 8px; }
.typical-plan__next { right: 8px; }
</style>
