<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import type { InternalApi } from 'nitropack/types'
import type { Tour } from '~/modules/tour'

defineProps<{
	tour: Tour
	item: InternalApi['/api/home']['get']['tours'][number]
	small: boolean
}>()
const emit = defineEmits<{ tour: [value: Tour] }>()
</script>

<template>
	<section
		class="virtual-tour"
		:class="{ 'virtual-tour--small': small }"
	>
		<Media
			class="virtual-tour__scene"
			:src="item.image"
			alt="Виртуальная прогулка"
		/>
		<button
			class="virtual-tour__tour"
			@click="emit('tour', tour)"
		>
			{{ item.title }}
		</button>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.virtual-tour__scene { @include shared.scene; }
.virtual-tour__tour { @include shared.tour; }
.virtual-tour {
	position: relative;
	.virtual-tour__tour { position: absolute; bottom: 10%; right: 6%; width: clamp(156px, 21vw, 420px); aspect-ratio: 1; font-size: 1.3em; }
	.virtual-tour__scene { min-height: 340px; }
}
.virtual-tour--small {
	margin: var(--section-gap) var(--home-inset);
	.virtual-tour__tour { width: auto; min-height: auto; aspect-ratio: auto; bottom: 50%; right: 50%; transform: translate(50%, 50%); }
}
</style>
