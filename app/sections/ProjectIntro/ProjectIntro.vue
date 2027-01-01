<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { InternalApi } from 'nitropack/types'
import Button from '~/common/components/ui/Button/Button.vue'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'
import Gallery from '~/common/components/Gallery.vue'

defineProps<{ story: InternalApi['/api/home']['get']['stories'][number], reverse: boolean }>()
const emit = defineEmits<{ callback: [] }>()
</script>

<template>
	<section
		class="intro"
		:class="{ 'intro--reverse': reverse }"
	>
		<div class="intro__content">
			<Media
				class="intro__icon"
				:src="story.icon"
				alt=""
			/>
			<h2 class="intro__subtitle">
				{{ story.title }}
			</h2>
			<p class="intro__copy">
				{{ story.text }}
			</p>
			<Button
				v-if="!reverse"
				@click="emit('callback')"
			>
				Заказать консультацию
			</Button>
			<ButtonLink
				v-else
				href="/search"
			>
				Параметрический поиск
			</ButtonLink>
		</div>
		<Gallery
			:images="story.images"
			:title="story.title"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.intro__subtitle { @include shared.subtitle; }
.intro__copy { @include shared.copy; }
.intro {
	margin: var(--section-gap) var(--home-inset);
	display: grid;
	grid-template-columns: 2fr 3fr;
	align-items: center;
	gap: 5vw;
	@media (max-width: $md) { grid-template-columns: 1fr; }
}
.intro--reverse {
	@media (min-width: ($md + 1px)) {
		grid-template-columns: 3fr 2fr;
		.intro__content { order: 2; }
	}
}
.intro__icon { width: 60px; }
</style>
