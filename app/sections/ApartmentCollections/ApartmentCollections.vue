<script setup lang="ts">
import type { InternalApi } from 'nitropack/types'
import Media from '~/common/components/ui/Media/Media.vue'
import HomeFlats from './components/HomeFlats.vue'
import TypicalFlats from './components/TypicalFlats.vue'

defineProps<{
	flats: InternalApi['/api/home']['get']['flats']
	typicalFlats?: InternalApi['/api/home']['get']['flats']
	typicalImage: string
	typical: string
}>()
</script>

<template>
	<section
		id="kvartira"
		class="apartment-collections"
	>
		<header class="apartment-collections__intro">
			<h2 class="apartment-collections__title">
				Типовые квартиры
			</h2>
			<p class="apartment-collections__copy">
				{{ typical }}
			</p>
			<Media
				class="apartment-collections__sketch"
				:src="typicalImage"
				alt=""
			/>
		</header>
		<TypicalFlats
			v-if="typicalFlats?.length || flats.length"
			:items="typicalFlats?.length ? typicalFlats : flats.slice(0, 3)"
		/>
		<HomeFlats
			v-if="flats.length"
			title="Варианты квартир"
			:items="flats"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.apartment-collections {
	--flats-background: #e1e6ef;
}

.apartment-collections__intro {
	position: relative;
	padding: var(--section-gap) var(--home-inset) clamp(36px, 5vw, 144px);
	background: var(--flats-background);
}

.apartment-collections__title {
	@include shared.title;
}

.apartment-collections__copy {
	max-width: 57%;
	white-space: pre-line;
}

.apartment-collections__sketch {
	position: absolute;
	z-index: 1;
	right: var(--home-inset);
	bottom: -3vw;
	width: 32vw;
	aspect-ratio: 1;
	object-fit: contain;
	pointer-events: none;
}

@media (max-width: $sm) {
	.apartment-collections__title { max-width: 60%; }
	.apartment-collections__copy { max-width: none; }
	.apartment-collections__sketch {
		top: 24px;
		width: min(32vw, 110px);
	}
}
</style>
