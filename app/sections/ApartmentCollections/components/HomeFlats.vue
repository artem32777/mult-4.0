<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { Swiper } from 'swiper'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import { shallowRef, ref } from 'vue'
import type { InternalApi } from 'nitropack/types'
import { iconNames } from '~/modules/svg-icon'
import Button from '~/common/components/ui/Button/Button.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'

defineProps<{ items: InternalApi['/api/home']['get']['flats'], title: string }>()
const swiper = shallowRef<Swiper>()
const alternate = ref<number[]>([])
</script>

<template>
	<div class="flats">
		<div class="flats__head">
			<h2 class="flats__title">
				{{ title }}
			</h2>
			<Button
				aria-label="Предыдущая квартира"
				variant="secondary"
				:icon-left="iconNames['chevron-left']"
				@click="swiper?.slidePrev()"
			/>
			<Button
				aria-label="Следующая квартира"
				variant="secondary"
				:icon-left="iconNames['chevron-right']"
				@click="swiper?.slideNext()"
			/>
		</div>
		<slot />
		<Carousel
			class="flats__rail"
			:slides="items"
			:options="{
				navigation: false,
				pagination: false,
				slidesPerView: 'auto',
				spaceBetween: '2%',
			}"
			@swiper="swiper = $event"
		>
			<template #slides="{ slide: flat, index: i }">
				<div class="flat">
					<button
						v-if="flat.images[0]"
						class="flat__image"
						:disabled="!flat.images[1]"
						:aria-label="'Сменить вид планировки ' + flat.title"
						@click="alternate[i] = alternate[i] ? 0 : 1"
					>
						<Media
							class="flat__plan"
							:src="alternate[i] && flat.images[1] ? flat.images[1] : flat.images[0]"
							:alt="flat.title"
						/>
						{{ flat.images[1] ? (alternate[i] ? '2 / 2' : '1 / 2') : '1 / 1' }}
					</button>
					<h3 class="flat__title">
						{{ flat.title }}
					</h3>
					<div class="flat__details">
						<div>Площадь<br><strong>{{ flat.area }}</strong></div>
						<div>Этаж<br><strong>{{ flat.floor }}</strong></div>
						<div>Цена<br><strong>{{ flat.price }}</strong></div>
					</div>
					<div class="flat__features">
						<span
							v-for="feature in flat.features"
							:key="feature"
							class="flat__tag"
						>{{ feature }}</span>
					</div>
					<Modal
						title="Заказать звонок"
						:subtitle="flat.title + ' · ' + flat.area"
						variant="fullscreen-mobile"
					>
						<template #trigger>
							<Button>Заказать звонок</Button>
						</template>
						<template #content>
							<CallbackForm />
						</template>
					</Modal>
				</div>
			</template>
		</Carousel>
	</div>
</template>

<style scoped lang="scss">
.flats { padding: 4vw var(--home-inset); background: #e1e6ef; }
.flats__head { display: flex; align-items: center; gap: 8px; margin-bottom: 32px; }
.flats__title { font-size: var(--home-title); font-weight: 700; margin-right: auto; line-height: 1.1; }
.flats__rail { position: relative; height: auto; padding-bottom: 14px; }
.flats__rail :deep(.carousel__slide) {
	width: 47%;
	height: auto;
	@media (max-width: $sm) { width: 95%; }
}
.flat {
	border-radius: 8px;
	background: white;
	padding: clamp(18px, 3vw, 60px);
	display: flex;
	flex-direction: column;
	align-items: start;
	gap: 20px;
}
.flat__image { width: 100%; color: #46618f; }
.flat__plan { width: 100%; height: clamp(200px, 24vw, 500px); object-fit: contain; }
.flat__title { font-size: clamp(20px, 1.8vw, 38px); font-weight: 700; }
.flat__details { display: flex; width: 100%; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.flat__features { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: auto; }
.flat__tag { font-size: .85em; background: var(--surface-muted); padding: 6px 12px; border-radius: 20px; }
</style>
