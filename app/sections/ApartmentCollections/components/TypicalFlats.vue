<script setup lang="ts">
import type { InternalApi } from 'nitropack/types'
import type { Swiper } from 'swiper'
import { computed, ref, shallowRef } from 'vue'
import Button from '~/common/components/ui/Button/Button.vue'
import Carousel from '~/common/components/ui/Carousel/Carousel.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'
import { iconNames } from '~/modules/svg-icon'
import TypicalPlan from './TypicalPlan.vue'

const props = defineProps<{ items: InternalApi['/api/home']['get']['flats'] }>()

const slides = computed(() => props.items.map(flat => ({
	...flat,
	features: 'typicalFeatures' in flat ? flat.typicalFeatures : flat.features,
})))

const swiper = shallowRef<Swiper>()
const active = ref(0)
const details = { area: 'Площадь', floor: 'Этаж', price: 'Цена' } as const
</script>

<template>
	<div
		class="typical"
		role="region"
		aria-roledescription="карусель"
		aria-label="Типовые квартиры"
	>
		<Carousel
			class="typical__carousel"
			:slides="slides"
			:options="{
				navigation: false,
				pagination: false,
				rewind: true,
				speed: 500,
			}"
			@swiper="swiper = $event"
			@slide-change="active = $event"
		>
			<template #slides="{ slide: flat, index }">
				<article
					class="typical-flat"
					:inert="index !== active"
				>
					<div class="typical-flat__plan">
						<TypicalPlan
							:flat="flat"
							:active="index === active"
						/>
					</div>
					<div class="typical-flat__details">
						<h3 class="typical-flat__title">
							{{ flat.title }}
						</h3>
						<dl class="typical-flat__facts">
							<div
								v-for="(label, field) in details"
								:key="field"
								class="typical-flat__row"
							>
								<dt>{{ label }}</dt>
								<dd>{{ flat[field] }}</dd>
							</div>
						</dl>
						<ul
							v-if="flat.features.length"
							class="typical-flat__tags"
						>
							<li
								v-for="(feature, i) in flat.features"
								:key="i"
							>
								{{ feature }}
							</li>
						</ul>
						<Modal
							title="Заказать звонок"
							:subtitle="flat.title + ' · ' + flat.area"
							variant="fullscreen-mobile"
						>
							<template #trigger>
								<Button class="typical-flat__callback">
									Заказать звонок
								</Button>
							</template>
							<template #content>
								<CallbackForm />
							</template>
						</Modal>
					</div>
				</article>
			</template>
		</Carousel>
		<div
			v-if="items.length > 1"
			class="typical__controls"
		>
			<span
				class="typical__count"
				aria-live="polite"
				aria-atomic="true"
			>
				<span>{{ active + 1 }}</span> / {{ items.length }}
			</span>
			<Button
				aria-label="Предыдущая квартира"
				:icon-left="iconNames['arrow-left']"
				@click="swiper?.slidePrev()"
			/>
			<Button
				aria-label="Следующая квартира"
				:icon-left="iconNames['arrow-right']"
				@click="swiper?.slideNext()"
			/>
		</div>
	</div>
</template>

<style scoped lang="scss">
.typical {
	--flat-unit: max(1px, .0625vw);
	--primary: var(--blue, #46618f);
	--primary-hover: #344c76;
	--on-primary: white;
	--ui-height-M: calc(40 * var(--flat-unit));
	--UI-radius-M: var(--ui-height-M);
	padding-inline: var(--home-inset);
	background: linear-gradient(var(--flats-background) 63%, white 63%);
	font-size: calc(16 * var(--flat-unit));

	:deep(button:focus-visible) {
		outline: 2px solid var(--primary-hover);
		outline-offset: 3px;
	}
}

.typical__carousel {
	position: relative;
	height: auto;
	background: white;
	border-radius: .5em;
	box-shadow: 0 .3em 3.75em rgba(33, 36, 32, .08);

	:deep(.carousel__slide) { height: auto; }
}

.typical-flat {
	position: relative;
	display: grid;
	grid-template-columns: minmax(0, 15fr) minmax(0, 10fr);
	align-items: center;
	gap: 3.85%;
	padding: 1.5em 7.14% 1.5em 3.57%;
}

.typical-flat__plan {
	height: max(390px, 32vw);
}

.typical-flat__details {
	display: grid;
	justify-items: start;
	gap: 1.5em;
}

.typical-flat__title {
	font-size: clamp(24px, 2vw, 2em);
	line-height: 1.2;
	font-weight: 700;
}

.typical-flat__facts {
	width: 100%;
	display: grid;
	gap: .5em;
	line-height: 1.5;
}

.typical-flat__row {
	display: flex;
	align-items: center;
	gap: 1em;

	&::before {
		content: '';
		flex: 1;
		height: .1em;
		background: rgba(32, 37, 30, .1);
	}

	dt { order: -1; }
	dd { white-space: nowrap; }
	&:last-child dd { font-weight: 700; }
}

.typical-flat__tags {
	display: flex;
	flex-wrap: wrap;
	gap: .25em;
	list-style: none;

	li {
		font-size: .875em;
		line-height: 1.5;
		padding: .42em 1.14em;
		border-radius: 2em;
		background: #ebebeb;
		color: #4a5049;
	}
}

.typical-flat__callback.button {
	font-size: inherit;
	font-weight: 700;
	padding-inline: 1.5em;
	margin-top: -.25em;
}

.typical__controls {
	display: flex;
	align-items: center;
	gap: 1em;
	padding: 2em 6.25% 0;

	:deep(.button-icon) {
		width: 1.125em;
		height: 1.125em;
	}
}

.typical__count {
	margin-right: auto;
	font-size: 1.375em;
	color: #858983;

	span { color: var(--primary); }
}

@media (max-width: $lg) {
	.typical-flat { padding-inline: 3%; grid-template-columns: 1.3fr 1fr; }
	.typical-flat__details { gap: 1em; }
}

@media (max-width: $md) {
	.typical-flat {
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		align-items: start;
		gap: 24px;
		padding: 24px 6%;
	}

	.typical-flat__plan { height: clamp(312px, 70vw, 512px); }
	.typical-flat__callback.button { margin-top: 0; }
	.typical__controls { padding: 20px 0; }
}
</style>
