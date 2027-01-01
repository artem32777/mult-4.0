<script setup lang="ts">
import ArticleBody from '~/common/components/ArticleBody.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import type { InternalApi } from 'nitropack/types'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'

defineProps<{
	posts: InternalApi['/api/home']['get']['posts']
	title: string
	blue: boolean
}>()
</script>

<template>
	<section
		class="updates"
		:class="{ 'updates--blue': blue }"
	>
		<h2 class="updates__title">
			{{ title }} <ButtonLink
				href="/news"
				:variant="blue ? 'on-media' : 'dark'"
			>
				Смотреть все
			</ButtonLink>
		</h2>
		<div
			class="updates__grid"
			:class="{ 'updates__grid--rail': !blue }"
		>
			<Modal
				v-for="post in posts"
				:key="post.id"
				variant="fullscreen-mobile"
				:title="post.category"
				:subtitle="post.date"
			>
				<template #trigger>
					<button class="updates__card">
						<Media
							v-if="post.image"
							class="updates__image"
							:src="post.image"
							alt=""
						/>
						<strong>{{ post.title }}</strong>
						<span v-if="!blue">{{ post.date }}</span>
					</button>
				</template>
				<template #content>
					<Media
						v-if="post.image"
						class="updates__scene"
						:src="post.image"
						alt=""
					/>
					<h3 class="updates__subtitle">
						{{ post.title }}
					</h3>
					<ArticleBody :text="post.body" />
				</template>
			</Modal>
		</div>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.updates__title { @include shared.title; }
.updates__subtitle { @include shared.subtitle; }
.updates__scene { @include shared.scene; }
.updates__grid { @include shared.grid($sm); }
.updates { padding: 5vw var(--home-inset); }
.updates--blue { background: var(--blue); color: white; }
.updates__card { display: flex; flex-direction: column; justify-content: end; min-height: clamp(270px, 24vw, 560px); gap: 20px; text-align: left; background: white; color: #20251e; padding: 20px; border: 1px solid #e3e5e9; border-radius: 8px; &:hover { color: var(--blue); } }
.updates__grid--rail { display: flex; overflow: auto; scroll-snap-type: x mandatory; padding-bottom: 12px; .updates__card { flex: 0 0 max(31%, min(300px, 90%)); scroll-snap-align: start; } }
.updates__image { margin-bottom: auto; width: 100%; aspect-ratio: 1.6; object-fit: cover; }
</style>
