<script setup lang="ts">
import { ApartmentTour } from '~/modules/tour'
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref, watch } from 'vue'
import { useClipboard } from '@vueuse/core'
import type { InternalApi } from 'nitropack/types'
import { useApiFetch } from '~/common/composables/useApiFetch'
import { navigateTo, useRoute } from '~/common/utils/router'
import { useFavoriteStore } from '../stores/favoriteStore'
import { iconNames } from '~/modules/svg-icon'
import Button from '~/common/components/ui/Button/Button.vue'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import Select from '~/common/components/ui/Select/Select.vue'
import Tabs from '~/common/components/ui/Tabs/Tabs.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'
import PremisesFilter, { type PremisesFilter as Filters } from './filters/PremisesFilter.vue'

const props = defineProps<{ favorites?: boolean, preview?: boolean }>()
const route = useRoute()
const store = useFavoriteStore()
const { copy, copied } = useClipboard({ legacy: true })
const { data, error } = await useApiFetch<InternalApi['/api/flats']['get']>('/flats', { query: { type: 'all' } })
if (error.value) throw error.value
const unitTypes = { flat: 'Квартиры', commercial: 'Коммерция', parking: 'Паркинги', storage: 'Кладовые' }
const unitType = typeof route.query.type === 'string' && Object.hasOwn(unitTypes, route.query.type) ? route.query.type : 'flat'
const list = (data.value ?? []).filter(item => props.favorites || item.type === unitType || route.query.unit === item.id)
const distinct = (key: 'rooms' | 'buildingId' | 'floor') => [...new Set(list.map(item => item[key]))].sort((a, b) => a - b)
function range(key: 'area' | 'price', step: number) {
	const values = list.map(item => item[key])
	const min = Math.floor(Math.min(...values, values.length ? Infinity : 0) / step) * step
	const max = Math.max(min + step, Math.ceil(Math.max(...values, 0) / step) * step)
	return { min, max, step }
}
const areaRange = range('area', 1)
const priceRange = range('price', 10000)
const allFeatures = [...new Set(list.flatMap(item => item.features))]

const selection = props.favorites && typeof route.query.selection === 'string' ? await $fetch('/api/selections/' + encodeURIComponent(route.query.selection)) as { ids: string[] } : null
const shared = computed(() => selection?.ids ?? (props.favorites && typeof route.query.ids === 'string' ? route.query.ids.split(',') : null))
const sort = ref('price')
const view = ref<'cards' | 'list' | 'plans'>('cards')
const limit = ref(9)
const features = ref<string[]>([])
const expanded = ref(false)

function readFilters(): Filters {
	const query = props.preview || props.favorites ? {} : route.query
	return {
		floor: query.floor !== undefined ? Number(query.floor) : undefined,
		buildingId: Number(query.buildingId) || undefined,
		rooms: query.rooms ? String(query.rooms).split(',').map(Number) : [],
		area: [Number(query.minArea) || areaRange.min, Number(query.maxArea) || areaRange.max],
		price: [Number(query.minPrice) || priceRange.min, Number(query.maxPrice) || priceRange.max],
	}
}
const filters = ref(readFilters())
const applied = ref(readFilters())
watch(() => route.fullPath, () => {
	filters.value = readFilters()
	applied.value = readFilters()
	limit.value = 9
})

function submit() {
	const { floor, buildingId, rooms, area, price } = filters.value
	return navigateTo({ path: '/search', query: {
		type: unitType,
		floor, buildingId, rooms: rooms.join(',') || undefined,
		minArea: area[0], maxArea: area[1], minPrice: price[0], maxPrice: price[1],
	} })
}
function reset() {
	features.value = []
	filters.value = { rooms: [], area: [areaRange.min, areaRange.max], price: [priceRange.min, priceRange.max] }
	if (!props.preview) return navigateTo({ path: '/search', query: { type: unitType } })
}
function options(placeholder: string, key: 'rooms' | 'buildingId' | 'floor') {
	return {
		type: 'select' as const, category: placeholder, placeholder, resetLabel: 'Все',
		items: distinct(key).map(value => ({
			title: key === 'buildingId' ? list.find(item => item.buildingId === value)!.building : key === 'rooms' && value === 0 ? 'Студия' : String(value),
			id: value, value, disabled: false, checked: false,
		})),
	}
}

const flats = computed(() => {
	const f = applied.value
	return list.filter((flat) => {
		if (props.favorites) return shared.value?.includes(flat.id) ?? store.favoriteSet.has(flat.id)
		if (route.query.unit && !props.preview) return flat.id === route.query.unit
		return (f.floor === undefined || flat.floor === f.floor)
			&& (!f.buildingId || flat.buildingId === f.buildingId)
			&& (!f.rooms.length || f.rooms.includes(flat.rooms))
			&& flat.area >= f.area[0]! && flat.area <= f.area[1]!
			&& flat.price >= f.price[0]! && flat.price <= f.price[1]!
			&& features.value.every(feature => flat.features.includes(feature))
	}).sort((a, b) => {
		switch (sort.value) {
			case 'expensive': return b.price - a.price
			case 'area': return a.area - b.area
			case 'floor': return a.floor - b.floor
			default: return a.price - b.price
		}
	})
})
const results = computed(() => view.value === 'plans' ? flats.value.filter((flat, index) => flats.value.findIndex(item => item.image === flat.image) === index) : flats.value)
const selected = ref<NonNullable<typeof data.value>[number]>()
const comparing = ref(false)

async function share() {
	const ids = flats.value.map(flat => flat.id)
	const saved = await $fetch('/api/selections', { method: 'POST', body: { ids } }).catch(() => null)
	await copy(window.location.origin + '/favorite?' + (saved ? 'selection=' + saved.id : 'ids=' + ids.join(',')))
}
</script>

<template>
	<div class="catalog">
		<nav
			v-if="!favorites && !preview"
			class="catalog__actions"
		>
			<template
				v-for="(label, key) in unitTypes"
				:key="key"
			>
				<a
					v-if="data?.some(f => f.type===key)"
					:href="'/search?type='+key"
					:aria-current="unitType===key?'page':undefined"
				>{{ label }}</a>
			</template>
		</nav>
		<PremisesFilter
			v-if="!favorites"
			v-model="filters"
			:floors="{ ...options('Этаж', 'floor'), multiselect: false }"
			:building="{ ...options('Корпус', 'buildingId'), multiselect: false }"
			:rooms="{ ...options('Количество комнат', 'rooms'), multiselect: true }"
			:area-range="areaRange"
			:price-range="priceRange"
			@submit="submit"
			@reset="reset"
		/>
		<template v-if="!preview">
			<template v-if="!favorites">
				<Button
					variant="secondary"
					:aria-expanded="expanded"
					@click="expanded = !expanded"
				>
					Дополнительные параметры
				</Button>
				<div
					v-if="expanded || features.length"
					class="catalog__actions"
				>
					<Button
						v-for="feature in allFeatures"
						:key="feature"
						:variant="features.includes(feature) ? 'primary' : 'secondary'"
						:aria-pressed="features.includes(feature)"
						@click="features = features.includes(feature) ? features.filter(item => item !== feature) : [...features, feature]"
					>
						{{ feature }}
					</Button>
				</div>
			</template>
			<div
				v-if="flats.length"
				class="catalog__actions"
			>
				<strong class="catalog__count">{{ shared ? 'Общая подборка' : 'Квартиры' }} · {{ flats.length }}</strong>
				<div class="catalog__sort">
					<Select
						v-model="sort"
						aria-label="Сортировка"
						:options="[
							{ value: 'price', label: 'Сначала дешевле' }, { value: 'expensive', label: 'Сначала дороже' },
							{ value: 'area', label: 'По площади' }, { value: 'floor', label: 'По этажу' },
						]"
					/>
				</div>
				<template v-if="favorites">
					<Button
						v-if="flats.length > 1"
						variant="secondary"
						@click="comparing = !comparing"
					>
						{{ comparing ? 'К карточкам' : 'Сравнить' }}
					</Button>
					<Button
						variant="secondary"
						@click="share"
					>
						{{ copied ? 'Ссылка скопирована' : 'Поделиться' }}
					</Button>
					<Button
						v-if="!shared"
						variant="secondary"
						@click="store.favoriteSet.clear()"
					>
						Очистить
					</Button>
					<ButtonLink
						v-else
						href="/favorite"
					>
						Моё избранное
					</ButtonLink>
				</template>
				<Tabs
					v-else
					v-model="view"
					variant="text"
					size="small"
					:items="[{ value: 'cards', label: 'Карточки' }, { value: 'list', label: 'Список' }, { value: 'plans', label: 'Планировки' }]"
				/>
			</div>
			<div
				v-if="!flats.length"
				class="catalog__empty"
			>
				<p>{{ favorites ? 'В избранном пока нет квартир' : 'Квартир с такими параметрами нет' }}</p>
				<ButtonLink
					v-if="favorites"
					href="/search"
				>
					Выбрать квартиру
				</ButtonLink>
				<Button
					v-else
					@click="reset"
				>
					Сбросить параметры
				</Button>
			</div>
			<div
				v-else-if="comparing && flats.length > 1"
				class="catalog__comparison"
			>
				<table>
					<tbody>
						<tr>
							<th>Квартира</th><td
								v-for="flat in flats"
								:key="flat.id"
							>
								№ {{ flat.id }}
							</td>
						</tr>
						<tr
							v-for="key in (['rooms', 'area', 'floor', 'buildingId', 'price'] as const)"
							:key="key"
						>
							<th>{{ { rooms: 'Комнаты', area: 'Площадь, м²', floor: 'Этаж', buildingId: 'Корпус', price: 'Цена, ₽' }[key] }}</th>
							<td
								v-for="flat in flats"
								:key="flat.id"
							>
								{{ flat[key].toLocaleString('ru-RU') }}
							</td>
						</tr>
						<tr
							v-for="feature in allFeatures"
							:key="feature"
						>
							<th>{{ feature }}</th><td
								v-for="flat in flats"
								:key="flat.id"
							>
								{{ flat.features.includes(feature) ? 'Есть' : '—' }}
							</td>
						</tr>
					</tbody>
				</table>
			</div>
			<div
				v-else
				class="catalog__grid"
				:class="{ 'catalog__grid--list': view === 'list' }"
			>
				<div
					v-for="flat in results.slice(0, limit)"
					:key="flat.id"
					class="flat"
				>
					<button
						class="flat__body"
						:class="{ 'flat__body--row': view === 'list' }"
						@click="selected = flat"
					>
						<Media
							v-if="flat.image"
							class="flat__plan"
							:src="flat.image"
							alt=""
						/>
						<strong>{{ flat.title }} · {{ flat.area.toLocaleString('ru-RU') }} м²</strong>
						<span v-if="view === 'plans'">{{ flats.filter(item => item.image === flat.image).length }} вариантов</span>
						<span v-else>№ {{ flat.number||flat.id }} · {{ flat.building }} · {{ flat.floor }} этаж</span>
						<span>{{ flat.features.join(' · ') }}</span>
						<strong>{{ view === 'plans' ? 'от ' : '' }} {{ flat.price.toLocaleString('ru-RU') }} ₽</strong>
					</button>
					<Button
						class="flat__favorite"
						:icon-left="iconNames.heart"
						:aria-label="store.favoriteSet.has(flat.id) ? 'Удалить из избранного' : 'Добавить в избранное'"
						:variant="store.favoriteSet.has(flat.id) ? 'primary' : 'secondary'"
						@click="store.favoriteSet.has(flat.id) ? store.removeFromFavorite(flat.id) : store.addToFavorite(flat.id)"
					/>
				</div>
			</div>
			<Button
				v-if="limit < results.length && !comparing"
				@click="limit += 9"
			>
				Показать ещё
			</Button>
			<Modal
				v-if="selected"
				:model-value="true"
				variant="fullscreen-mobile"
				:title="selected.title + ' № ' + (selected.number || selected.id)"
				:subtitle="selected.features.join(' · ')"
				@update:model-value="selected = undefined"
			>
				<template #content>
					<Media
						v-if="selected.image"
						class="flat__plan"
						:src="selected.image"
						alt="Планировка"
					/>
					<p>{{ selected.area.toLocaleString('ru-RU') }} м² · {{ selected.building }} · {{ selected.floor }} этаж · {{ selected.price.toLocaleString('ru-RU') }} ₽</p>
					<p v-if="selected.livingArea || selected.kitchenArea">
						<span v-if="selected.livingArea">Жилая площадь {{ selected.livingArea }} м² </span>
						<span v-if="selected.kitchenArea">Кухня {{ selected.kitchenArea }} м²</span>
					</p>
					<p v-if="selected.completion">
						Срок сдачи · {{ selected.completion }}
					</p>
					<ApartmentTour
						v-if="selected.planoplan"
						:key="selected.planoplan"
						:uid="selected.planoplan"
						:title="selected.title"
					/>
					<a
						:href="'/api/estate/'+selected.id+'/pdf'"
						download
					>Скачать планировку и цену в PDF</a>

					<div
						v-if="view === 'plans'"
						class="catalog__actions"
					>
						<Button
							v-for="item in flats.filter(item => item.image === selected?.image)"
							:key="item.id"
							size="small"
							:variant="item.id === selected.id ? 'primary' : 'secondary'"
							@click="selected = item"
						>
							№ {{ item.id }}
						</Button>
					</div>
					<h3 class="catalog__count">
						Заказать звонок
					</h3>
					<CallbackForm
						:key="selected.id"
						:unit-id="selected.id"
					/>
				</template>
			</Modal>
		</template>
	</div>
</template>

<style scoped lang="scss">
.catalog { display: grid; justify-items: start; gap: 20px; grid-template-columns: minmax(0, 1fr); }
.catalog__actions { width: 100%; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.catalog__sort { width: min(100%, 210px); }
.catalog__count { margin: 14px auto 14px 0; font-size: 24px; }
.catalog__grid {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 2vw;
	width: 100%;
	@media (max-width: $md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	@media (max-width: 640px) { grid-template-columns: 1fr; gap: 16px; }
}
.catalog__grid--list { grid-template-columns: 1fr; }
.catalog__comparison {
	max-width: 100%;
	overflow: auto;
	:deep(th), :deep(td) { padding: 14px; min-width: 150px; text-align: left; border-bottom: 1px solid var(--border-muted); }
}
.catalog__empty { padding: 48px 0; display: grid; gap: 20px; justify-items: start; font-size: 22px; }
.flat { position: relative; border: 1px solid var(--border-muted); border-radius: 8px; &:hover { border-color: var(--birch); } }
.flat__body { display: grid; text-align: left; gap: 10px; padding: 32px 22px; width: 100%; }
.flat__plan { width: 100%; height: 220px; object-fit: contain; padding: 20px; }
.flat__body--row {
	@media (min-width: $md) {
		grid-template-columns: 130px 2fr 2fr 1.5fr 1fr;
		align-items: center;
		padding: 10px 68px 10px 12px;
		.flat__plan { height: 100px; padding: 6px; }
	}
}
.flat__favorite { position: absolute; top: 12px; right: 12px; }
</style>
