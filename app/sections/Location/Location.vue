<script setup lang="ts">
import YandexMap from '~/common/components/YandexMap.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref } from 'vue'
import type { InternalApi } from 'nitropack/types'
import Button from '~/common/components/ui/Button/Button.vue'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'

const props = defineProps<{
	location: InternalApi['/api/home']['get']['location']
	route: string
	markers: InternalApi['/api/home']['get']['markers']
}>()

const hidden = ref<string[]>([])
const points = computed(() => props.markers.filter(item => !hidden.value.includes(item.name)).map(item => item.coords))
</script>

<template>
	<section
		id="location"
		class="location"
	>
		<h2 class="location__title">
			Расположение
		</h2>
		<div class="location__facts">
			<div
				v-for="item in location"
				:key="item.title"
				class="location__fact"
			>
				<Media
					class="location__icon"
					:src="item.icon"
					alt=""
				/>{{ item.title }}
			</div>
		</div>
		<ButtonLink :href="route">
			Проложить маршрут
		</ButtonLink>
		<div class="location__controls">
			<strong>Объекты на карте</strong>
			<Button
				size="small"
				variant="secondary"
				@click="hidden = hidden.length ? [] : markers.slice(1).map(item => item.name)"
			>
				{{ hidden.length ? 'Показать все' : 'Скрыть все' }}
			</Button>
			<Button
				v-for="marker in markers.slice(1)"
				:key="marker.name"
				size="small"
				:variant="hidden.includes(marker.name) ? 'secondary' : 'primary'"
				:aria-pressed="!hidden.includes(marker.name)"
				@click="hidden = hidden.includes(marker.name) ? hidden.filter(name => name !== marker.name) : [...hidden, marker.name]"
			>
				{{ marker.name }}
			</Button>
		</div>
		<YandexMap
			class="location__map"
			:center="[30.245353, 59.964175]"
			:zoom="15"
			:points="points"
			title="Расположение комплекса на карте"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.location { margin: var(--section-gap) var(--home-inset); }
.location__title { @include shared.title; }
.location__map { @include shared.map; }
.location__controls { @include shared.controls; }
.location__facts { @include shared.grid($sm); margin-bottom: 30px; }
.location__icon { flex: 0 0 40px; aspect-ratio: 1; }
.location__fact { display: flex; gap: 16px; align-items: center; }
</style>
