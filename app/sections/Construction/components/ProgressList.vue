<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref } from 'vue'
import type { InternalApi } from 'nitropack/types'
import { useApiFetch } from '~/common/composables/useApiFetch'
import Select from '~/common/components/ui/Select/Select.vue'
import Tabs from '~/common/components/ui/Tabs/Tabs.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import Gallery from '~/common/components/Gallery.vue'

defineProps<{ preview?: boolean }>()
const { data, error } = await useApiFetch<InternalApi['/api/progress']['get']>('/progress')
if (error.value) throw error.value

function albumTitle(album: { title: string, year: string }) {
	return album.title.includes(album.year) ? album.title : album.title + ' ' + album.year
}
const tab = ref('Фотоотчёты')
const building = ref('')
const year = ref('')
const albums = computed(() => data.value?.albums.filter(album => (!year.value || album.year === year.value) && (!building.value || album.building === building.value)) ?? [])
</script>

<template>
	<div
		v-if="data"
		class="progress"
	>
		<div
			class="progress__filters"
		>
			<Tabs
				v-model="tab"
				:items="['Фотоотчёты', 'Онлайн'].map(label => ({ label, value: label }))"
			/>
			<template v-if="!preview && tab !== 'Онлайн'">
				<div class="progress__select">
					<Select
						v-model="building"
						placeholder="Все корпуса"
						:options="[{ label: 'Все корпуса', value: '' }, ...Array.from(new Set(data.albums.map(item => item.building)), label => ({ label, value: label }))]"
					/>
				</div>
				<div class="progress__select">
					<Select
						v-model="year"
						placeholder="Все годы"
						:options="[{ label: 'Все годы', value: '' }, ...Array.from(new Set(data.albums.map(item => item.year)), label => ({ label, value: label }))]"
					/>
				</div>
			</template>
		</div>
		<div class="progress__grid">
			<template v-if="tab === 'Онлайн'">
				<Modal
					v-for="camera in data.cameras"
					:key="camera.title"
					:title="camera.title"
					:subtitle="camera.url ? 'Трансляция' : 'Снимок с площадки'"
					variant="fullscreen-mobile"
				>
					<template #trigger>
						<button class="album">
							<Media
								class="album__image"
								:src="camera.image"
								alt=""
							/>
							<strong>{{ camera.title }}</strong>
						</button>
					</template>
					<template #content>
						<p v-if="camera.description">
							{{ camera.description }}
						</p>
						<a
							v-if="camera.url"
							:href="camera.url"
							target="_blank"
							rel="noopener"
						>Открыть трансляцию ↗</a>
						<Media
							class="album__image"
							:src="camera.image"
							:alt="camera.title"
						/>
					</template>
				</Modal>
			</template>
			<template v-else>
				<Modal
					v-for="album in albums.slice(0, preview ? 3 : albums.length)"
					:key="album.title"
					:title="albumTitle(album)"
					:subtitle="album.building"
					variant="fullscreen-mobile"
				>
					<template #trigger>
						<button class="album">
							<Media
								v-if="album.photos[0]"
								class="album__image"
								:src="album.photos[0]"
								alt=""
							/>
							<strong>{{ albumTitle(album) }}</strong>
							<span class="album__caption">{{ album.building }} · {{ album.photos.length }} фото</span>
						</button>
					</template>
					<template #content>
						<p v-if="album.comment">
							{{ album.comment }}
						</p>
						<p v-if="album.description">
							{{ album.description }}
						</p>
						<a
							v-for="(video, i) in album.videos"
							:key="video"
							:href="video"
							target="_blank"
							rel="noopener noreferrer"
						>
							Видео со стройки {{ i + 1 }} ↗
						</a>
						<Gallery
							:images="album.photos"
							:title="album.title"
						/>
					</template>
				</Modal>
			</template>
		</div>
	</div>
</template>

<style scoped lang="scss">
.progress__select { width: min(100%, 180px); }
.progress__filters { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 30px; }
.progress__grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 32px 2vw;
	@media (max-width: $md) { grid-template-columns: repeat(2, 1fr); }
	@media (max-width: 640px) { grid-template-columns: 1fr; }
}
.album { text-align: left; padding: 0; font-size: 24px; &:hover { color: #527b53; } }
.album__image { display: block; width: 100%; aspect-ratio: 1.5; object-fit: cover; border-radius: 8px; margin-bottom: 16px; }
.album__caption { display: block; font-size: 16px; color: var(--text-muted); }
</style>
