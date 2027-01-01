<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref } from 'vue'
import { useApiFetch } from '~/common/composables/useApiFetch'
import type { InternalApi } from 'nitropack/types'
import Button from '~/common/components/ui/Button/Button.vue'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'

const props = defineProps<{ views: InternalApi['/api/home']['get']['views'] }>()

const angle = ref(0)
const { data: units } = await useApiFetch<InternalApi['/api/flats']['get']>('/flats', { query: { type: 'all' } })
const { data: visual } = await useApiFetch<InternalApi['/api/estate/visual']['get']>('/estate/visual')
const buildings = computed(() => [...new Map(units.value?.filter(f => f.type === 'flat').map(f => [f.buildingId, f.building]) ?? [])])
const currentView = computed(() => props.views[angle.value])
</script>

<template>
	<section
		id="visual"
		class="visual"
	>
		<Media
			v-if="currentView"
			class="visual__scene"
			:src="currentView"
			alt="Вид жилого комплекса"
		/>
		<div class="visual__buttons">
			<Button
				variant="on-media"
				@click="angle = (angle+1)%views.length"
			>
				Сменить ракурс
			</Button>
			<ButtonLink
				v-for="[building, title] in buildings"
				:key="building"
				:href="'/search?buildingId=' + building"
				variant="on-media"
			>
				{{ title }}
			</ButtonLink>
			<ButtonLink
				v-if="visual?.length"
				href="/visual"
				variant="on-media"
			>
				Выбрать на плане
			</ButtonLink>
		</div>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.visual__scene { @include shared.scene; }
.visual {
	position: relative;
	.visual__scene { min-height: 340px; }
}
.visual__buttons { position: absolute; bottom: 10%; left: 6%; display: flex; flex-wrap: wrap; gap: 12px; }
</style>
