<script setup lang="ts">
import ArticleBody from '~/common/components/ArticleBody.vue'

defineProps<{ title: string, text: string, image?: string, date?: string }>()
</script>

<template>
	<section>
		<NuxtLink
			v-if="date"
			to="/news"
		>Новости и акции</NuxtLink>
		<p v-if="date">
			{{ date }}
		</p>
		<h2>{{ title }}</h2>
		<img
			v-if="image"
			:src="image"
			alt=""
		>
		<ArticleBody :text="text" />
	</section>
</template>

<style scoped>
section { margin: 4rem var(--gutter); max-width: 85ch; }
h2 { font-size: clamp(26px, 3vw, 48px); margin-bottom: 1em; }
p { white-space: pre-line; line-height: 1.65; }
img { max-width: 100%; margin-bottom: 2rem; }
</style>
