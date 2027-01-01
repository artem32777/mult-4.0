<script setup lang="ts">
import ArticleBody from '~/common/components/ArticleBody.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref, watch } from 'vue'
import type { InternalApi } from 'nitropack/types'
import { useApiFetch } from '~/common/composables/useApiFetch'
import { useRoute } from '~/common/utils/router'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import Pagination from '~/common/components/ui/Pagination/Pagination.vue'
import Tabs from '~/common/components/ui/Tabs/Tabs.vue'

const props = defineProps<{ category?: string }>()
const route = useRoute()
const { data, error } = await useApiFetch<InternalApi['/api/news']['get']>('/news')
if (error.value) throw error.value

const tab = ref(route.query.category === 'promo' ? 'Акции' : route.query.category === 'news' ? 'Новости' : 'Все')
const page = ref(1)
watch(tab, () => {
	page.value = 1
})
const news = computed(() => (data.value ?? []).filter(item => props.category ? item.category === props.category : !tab.value || tab.value === 'Все' || item.category === tab.value))
</script>

<template>
	<div class="news">
		<Tabs
			v-if="!category"
			v-model="tab"
			:items="['Все', 'Новости', 'Акции'].map(label => ({ label, value: label }))"
		/>
		<div class="news__grid">
			<Modal
				v-for="item in news.slice((page - 1) * 6, category ? 3 : page * 6)"
				:key="item.id"
				:title="item.category"
				:subtitle="item.date"
				variant="fullscreen-mobile"
			>
				<template #trigger>
					<button class="story">
						<Media
							v-if="item.image"
							class="story__image"
							:src="item.image"
							alt=""
						/>
						<span>{{ item.category }}</span>
						<strong class="story__title">{{ item.title }}</strong>
						<span>{{ item.date }}</span>
					</button>
				</template>
				<template #content>
					<Media
						v-if="item.image"
						class="news__image"
						:src="item.image"
						alt=""
					/>
					<h2 class="story__title">
						{{ item.title }}
					</h2>
					<ArticleBody :text="item.body" />
					<NuxtLink :to="item.href">Открыть на отдельной странице</NuxtLink>
				</template>
			</Modal>
		</div>
		<Pagination
			v-if="!category && news.length > 6"
			v-model:page="page"
			:total-pages="news.length"
			:items-per-page="6"
		/>
	</div>
</template>

<style scoped lang="scss">
.news { display: grid; justify-items: start; gap: 32px; }
.news__grid {
	width: 100%;
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 1.85vw;
	@media (max-width: $md) { grid-template-columns: repeat(2, 1fr); }
	@media (max-width: 640px) { grid-template-columns: 1fr; gap: 16px; }
}
.story {
	isolation: isolate;
	position: relative;
	overflow: hidden;
	border: 1px solid var(--birch);
	border-radius: 8px;
	display: flex;
	flex-direction: column;
	align-items: start;
	justify-content: space-between;
	text-align: left;
	padding: clamp(24px, 2.8vw, 52px);
	min-height: clamp(315px, 26vw, 440px);
	transition: color .3s, background-color .3s;
	&:hover, &:focus-visible {
		color: white;
		background-color: black;
		.story__image { opacity: .48; }
	}
}
.story__image {
	position: absolute;
	inset: 0;
	z-index: -1;
	opacity: 0;
	transition: opacity .3s;
	width: 100%;
	height: 100%;
	object-fit: cover;
}
.story__title { font-size: clamp(22px, 1.9vw, 36px); line-height: 1.2; margin: 20px 0; }
.news__image { width: 100%; max-height: 320px; object-fit: cover; }
</style>
