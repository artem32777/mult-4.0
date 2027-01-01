import type { Swiper } from 'swiper/vue'

export interface CarouselProps<T = unknown> {
	/** Массив слайдов. */
	slides: T[]
	/** Пропсы свайпера */
	options?: SwiperVueOptions
}

export type SwiperVueOptions = InstanceType<typeof Swiper>['$props']
