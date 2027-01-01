<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { InternalApi } from 'nitropack/types'
import Modal from '~/common/components/ui/Modal/Modal.vue'

defineProps<{ group: InternalApi['/api/home']['get']['benefits'][number], pair: boolean }>()
</script>

<template>
	<section
		class="benefits"
	>
		<p v-if="group.subtitle">
			{{ group.subtitle }}
		</p>
		<h2
			v-if="group.title"
			class="benefits__title"
		>
			{{ group.title }}
		</h2>
		<div
			class="benefits__grid"
			:class="{ 'benefits__grid--pair': pair }"
		>
			<Modal
				v-for="(item, j) in group.items"
				:key="j"
				:title="item.title"
				variant="fullscreen-mobile"
			>
				<template #trigger>
					<button class="benefits__item">
						<Media
							v-if="item.image"
							class="benefits__image"
							:src="item.image"
							alt=""
						/>
						<span class="benefits__caption">{{ item.title }}</span>
					</button>
				</template>
				<template #content>
					<Media
						v-if="item.image"
						class="benefits__scene"
						:src="item.image"
						alt=""
					/>
					<p>{{ item.text }}</p>
				</template>
			</Modal>
		</div>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.benefits__scene { @include shared.scene; }
.benefits { margin: var(--section-gap) 5.55vw; text-align: center; }
.benefits__title { font-weight: 700; font-size: var(--heading); line-height: 1.15; max-width: 19em; margin: 16px auto 36px; }
.benefits__grid {
	display: grid;
	grid-template-columns: repeat(3, 1fr);
	gap: 1vw;
	@media (max-width: $sm) { grid-template-columns: 1fr; gap: 16px; }
}
.benefits__grid--pair { @media (min-width: ($sm + 1px)) { grid-template-columns: 1fr 1fr; } }
.benefits__item {
	position: relative;
	isolation: isolate;
	overflow: hidden;
	background: var(--blue);
	color: white;
	text-align: left;
	display: flex;
	align-items: end;
	aspect-ratio: 1.15;
	border-radius: 8px;
	&:hover { .benefits__image { transform: scale(1.05); } }
}
.benefits__image { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -1; transition: transform .3s; }
.benefits__caption { width: 100%; padding: 12% 7% 7%; background: linear-gradient(transparent, #000a); font-weight: 700; font-size: 1.2em; }
</style>
