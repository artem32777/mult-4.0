<script setup lang="ts">
import type { InternalApi } from 'nitropack/types'
import Gallery from '~/common/components/Gallery.vue'

defineProps<{ images?: InternalApi['/api/home']['get']['galleries'][number] }>()
</script>

<template>
	<section
		id="gallery2"
		class="project-gallery"
	>
		<Gallery
			v-if="images"
			:images="images"
			title="Галерея проекта"
		/>
	</section>
</template>
