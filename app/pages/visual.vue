<script setup lang="ts">
import { ApartmentTour } from '~/modules/tour'
import { computed, ref, watch } from 'vue'
import { useFetch } from '#imports'
import { useRoute } from '~/common/utils/router'
import type { Data } from '#shared/site'

const route = useRoute()
const selector = computed(() => String(route.query.selector || '1'))
const node = computed(() => route.query.node ? String(route.query.node) : undefined)
const tour = ref('')
const { data: views, status } = await useFetch<Data<'visual'>[]>('/api/estate/visual', { query: { selector, node } })
const index = computed(() => {
	const n = Number(route.query.angle) - 1
	return Number.isInteger(n) && n >= 0 && n < (views.value?.length ?? 0) ? n : 0
})
const current = computed(() => views.value?.[index.value])
watch(() => route.fullPath, () => {
	tour.value = ''
})
function destination(target?: string, angle?: number) {
	return { path: '/visual', query: { selector: selector.value, node: target || undefined, angle: angle ? String(angle) : undefined } }
}
</script>

<template>
	<main>
		<nav>
			<a href="/">На главную</a><a href="/search">Подбор по параметрам</a>
			<NuxtLink
				v-if="node"
				:to="destination(current?.parent)"
			>Назад</NuxtLink>
		</nav>
		<p v-if="status === 'pending'">
			Загрузка…
		</p>
		<template v-else-if="current">
			<h1>{{ current.title }}</h1>
			<nav v-if="views && views.length > 1">
				<NuxtLink
					v-for="(angle, i) in views"
					:key="angle.image"
					:aria-current="index === i ? 'page' : undefined"
					:to="destination(node, i+1)"
				>
					Ракурс {{ i + 1 }}
				</NuxtLink>
			</nav>
			<p v-if="!current.image">
				План этажа недоступен. Помещения в продаже
			</p>
			<svg
				v-else
				:viewBox="'0 0 ' + current.width + ' ' + current.height"
			>
				<image
					:href="current.image"
					:width="current.width"
					:height="current.height"
				/>
				<a
					v-for="(mask, i) in current.masks"
					:key="i"
					:href="mask.unit ? '/search?unit=' + encodeURIComponent(mask.target) + '&type=all' : '/visual?selector=' + encodeURIComponent(selector) + '&node=' + encodeURIComponent(mask.target)"
					:aria-label="mask.title"
				>
					<path :d="mask.path">
						<title>{{ mask.title }}</title>
					</path>
				</a>
				<g
					v-for="(pin, i) in current.pointers"
					:key="'pin-' + i"
					:transform="'translate(' + pin.x + ' ' + pin.y + ')'"
					:class="{ panorama: pin.planoplan }"
					:tabindex="pin.planoplan ? 0 : undefined"
					:role="pin.planoplan ? 'button' : undefined"
					:aria-label="pin.title"
					@click="pin.planoplan && (tour = pin.planoplan)"
					@keydown.enter="pin.planoplan && (tour = pin.planoplan)"
					@keydown.space.prevent="pin.planoplan && (tour = pin.planoplan)"
				>
					<circle
						v-if="pin.planoplan"
						:r="pin.size / 2"
						fill="#134d95"
						stroke="white"
						stroke-width="2"
					/>
					<text
						text-anchor="middle"
						dominant-baseline="central"
						:font-size="pin.size * (pin.planoplan ? 0.34 : 0.7)"
						fill="white"
						stroke="#142946"
						stroke-width="4"
						paint-order="stroke"
					>{{ pin.planoplan ? '360°' : pin.title }}</text>
				</g>
			</svg>
			<div
				v-if="tour"
				class="panorama-view"
			>
				<button @click="tour = ''">
					Закрыть панораму
				</button>
				<ApartmentTour
					:key="tour"
					:uid="tour"
					:title="current.title"
				/>
			</div>
			<p v-if="!current.masks.length">
				Нет доступных помещений.
			</p>
			<nav>
				<template
					v-for="(mask, i) in current.masks"
					:key="i"
				>
					<a
						v-if="mask.unit"
						:href="'/search?unit=' + encodeURIComponent(mask.target) + '&type=all'"
					>{{
						mask.title
					}}</a>
					<NuxtLink
						v-else
						:to="destination(mask.target)"
					>
						{{ mask.title }}
					</NuxtLink>
				</template>
			</nav>
		</template>
		<p v-else>
			Нет ракурсов для этого уровня.
		</p>
	</main>
</template>

<style scoped>
main {
	max-width: 1400px;
	margin: auto;
	padding: 30px;
	font: 16px/1.5 system-ui;
	color: #162d44;
}
nav {
	display: flex;
	gap: 14px;
	flex-wrap: wrap;
	margin: 15px 0;
	align-items: center;
}
button,
a {
	cursor: pointer;
	color: #164e94;
}
.panorama { cursor: pointer; }
.panorama:focus circle, .panorama:hover circle { fill: #087c67; }
.panorama-view { min-height: 45vh; }
a[aria-current='page'] {
	font-weight: bold;
}
svg {
	width: 100%;
	max-height: 70vh;
	background: #f4f6fa;
}
path {
	fill: #128fe62b;
	stroke: #126aad;
	stroke-width: 2;
}
a:hover path,
a:focus path {
	fill: #126aad80;
}
</style>
