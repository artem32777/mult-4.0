<script setup lang="ts">
import { ref } from 'vue'
import type { InternalApi } from 'nitropack/types'
import Button from '~/common/components/ui/Button/Button.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'
import LayoutGallery from './components/LayoutGallery.vue'

defineProps<{ items: InternalApi['/api/home']['get']['layouts'], text: string }>()
const expanded = ref(false)
</script>

<template>
	<section
		class="layouts"
		aria-label="Планировки квартир"
	>
		<div class="layouts__head">
			<h2 class="layouts__title">
				Планировки квартир
			</h2>
			<p class="layouts__intro">
				{{ text }}
			</p>
		</div>
		<div
			class="layouts__grid"
			:class="{ 'layouts__grid--expanded': expanded }"
		>
			<div
				v-for="flat in items"
				:key="flat.title"
				class="layout-card"
			>
				<LayoutGallery
					:title="flat.title"
					:images="flat.images"
					:tour="flat.tour"
				/>
				<h3 class="layout-card__title">
					{{ flat.title }}
				</h3>
				<div class="layout-card__details">
					<div class="layout-card__field">
						Площадь<strong class="layout-card__value">{{ flat.area }}</strong>
					</div>
					<div class="layout-card__field">
						Этажи<strong class="layout-card__value">{{ flat.floor }}</strong>
					</div>
					<div class="layout-card__field">
						Цена<strong class="layout-card__value">{{ flat.price }}</strong>
					</div>
				</div>
				<div class="layout-card__features">
					<span
						v-for="(feature, index) in flat.features"
						:key="index"
						class="layout-card__tag"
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
		</div>
		<div
			v-if="items.length > 2"
			class="layouts__more"
		>
			<Button
				:aria-expanded="expanded"
				@click="expanded = !expanded"
			>
				{{ expanded ? 'Скрыть все планировки' : 'Показать все планировки' }}
			</Button>
		</div>
	</section>
</template>

<style scoped lang="scss">
.layouts {
	--layout-bg: #e1e5ed;
	--layout-inset: 11.111vw;
	color: #0e183c;
	@media (max-width: 1279px) { --layout-inset: 8.333vw; }
}
.layouts__head {
	padding: clamp(48px, 6vw, 160px) var(--layout-inset) 0;
	background: var(--layout-bg);
}
.layouts__title {
	font-size: clamp(32px, 3vw, 96px);
	font-weight: 700;
	letter-spacing: -.03em;
	line-height: 1.15;
}
.layouts__intro {
	width: 53.57%;
	padding-bottom: clamp(28px, 2.67vw, 84px);
	font-size: clamp(16px, 1.125vw, 36px);
	line-height: 1.5;
	color: #20251e;
	@media (max-width: 1279px) { width: 100%; }
}
.layouts__grid {
	display: grid;
	grid-template-columns: repeat(2, 1fr);
	gap: 1.5vw 2.778vw;
	padding-inline: var(--layout-inset);
	background: linear-gradient(var(--layout-bg) 25vw, white 25vw);
	@media (max-width: 1279px) {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--layout-inset);
		scrollbar-width: none;
		background: linear-gradient(var(--layout-bg) 50%, white 50%);
	}
	&:not(.layouts__grid--expanded) {
		@media (min-width: 1280px) {
			.layout-card {
				&:nth-child(n + 3) { display: none; }
			}
		}
	}
}
.layouts__more {
	display: flex;
	justify-content: center;
	margin-top: 32px;
	@media (max-width: 1279px) { display: none; }
}
.layout-card {
	background: white;
	border: 1px solid #daded8;
	border-radius: .5vw;
	padding: 1.5vw 3.88vw 3.5vw;
	color: #20251e;
	display: flex;
	flex-direction: column;
	align-items: start;
	@media (max-width: 1279px) {
		flex: 0 0 48.33%;
		scroll-snap-align: start;
		padding: 20px 4vw 32px;
		border-radius: 8px;
	}
	@media (max-width: 669px) { flex-basis: 100%; padding-inline: 7vw; }
}
.layout-card__title {
	font-weight: 700;
	font-size: clamp(20px, 1.5vw, 48px);
	line-height: 1.3;
	margin: clamp(16px, 1.5vw, 48px) 0;
}
.layout-card__details {
	width: 100%;
	display: grid;
	grid-template-columns: 4fr 3fr 5.5fr;
	column-gap: 3.7%;
	@media (max-width: 1279px) { grid-template-columns: 1fr; gap: 8px; }
}
.layout-card__field {
	color: #777b75;
	font-size: clamp(14px, 1vw, 32px);
	@media (max-width: 1279px) { display: flex; justify-content: space-between; align-items: baseline; }
}
.layout-card__value {
	display: block;
	color: #20251e;
	font-size: clamp(16px, 1.375vw, 44px);
	margin-top: .35vw;
}
.layout-card__features { display: flex; flex-wrap: wrap; gap: 6px; margin: clamp(22px, 2vw, 64px) 0 clamp(16px, 1.25vw, 40px); }
.layout-card__tag { font-size: clamp(12px, .875vw, 28px); padding: .45em .9em; border-radius: 100px; background: #ebebeb; }
</style>
