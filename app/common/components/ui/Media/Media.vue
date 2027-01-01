<script setup lang="ts">
import Picture from '../Picture/Picture.vue'
import Video from '../Video/Video.vue'
import type { MediaProps } from './Media.types'

const props = defineProps<MediaProps>()
</script>

<template>
	<Video
		v-if="props.type === 'video'"
		:src="props.src"
		:poster="props.poster"
		:controls="props.controls"
		:preload="props.preload"
	/>
	<Picture
		v-else
		:src="props.src"
		:src-set="props.srcSet"
		:alt="props.alt"
		:width="props.width"
		:height="props.height"
		:loading="props.loading"
		:fetch-priority="props.fetchPriority"
		:decoding="props.decoding"
	/>
</template>
