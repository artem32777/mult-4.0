<script setup lang="ts">
import type { VideoProps } from './Video.types'

defineProps<VideoProps>()
</script>

<template>
	<video
		class="video"
		:src="src"
		:poster="poster"
		:controls="controls"
		:preload="preload"
	/>
</template>

<style scoped lang="scss">
.video {
	display: block;
	width: 100%;
}
</style>
