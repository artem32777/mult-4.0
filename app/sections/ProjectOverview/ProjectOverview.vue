<script setup lang="ts">
import Button from '~/common/components/ui/Button/Button.vue'

defineProps<{ about: string }>()
const emit = defineEmits<{ callback: [] }>()
</script>

<template>
	<section
		id="about-us"
		class="project-overview"
	>
		<h2 class="project-overview__title">
			О проекте
		</h2>
		<p class="project-overview__copy">
			{{ about }}
		</p>
		<Button @click="emit('callback')">
			Заказать консультацию
		</Button>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.project-overview { margin: var(--section-gap) var(--home-inset); }
.project-overview__title { @include shared.title; }
.project-overview__copy { @include shared.copy; }
</style>
