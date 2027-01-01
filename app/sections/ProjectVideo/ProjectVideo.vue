<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'

defineProps<{ poster?: string }>()
</script>

<template>
	<section class="project-video">
		<Media
			type="video"
			class="project-video__scene"
			controls
			preload="none"
			:poster="poster"
			src="/videos/quarter.mp4"
			aria-label="Галерея 2"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.project-video { margin: var(--section-gap) var(--home-inset); }
.project-video__scene { @include shared.scene; }
</style>
