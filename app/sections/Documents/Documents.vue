<script setup lang="ts">
type Category = { title: string, alias?: string, items: { title: string, date: string, href: string, author?: string }[] }
defineProps<{ documents: (Category & { categories?: Category[] })[] }>()
</script>

<template>
	<section
		id="documents"
		class="documents"
	>
		<h2 class="documents__title">
			Документы
		</h2>
		<details
			v-for="(group, i) in documents"
			:id="group.alias || undefined"
			:key="i"
			class="documents__item"
		>
			<summary class="documents__summary">
				{{ group.title }} · {{ group.items.length }}
			</summary>
			<div
				v-for="(category, index) in group.categories?.length ? group.categories : [group]"
				:key="index"
			>
				<h3
					v-if="group.categories?.length"
					:id="category.alias || undefined"
				>
					{{ category.title }}
				</h3>
				<a
					v-for="(doc, n) in category.items"
					:key="n"
					class="documents__file"
					:href="doc.href"
					download
				>
					<span>{{ doc.title }}<small v-if="doc.author"> · {{ doc.author }}</small></span>
					<span>{{ doc.date }} ↓</span>
				</a>
			</div>
		</details>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.documents { margin: var(--section-gap) 5.55vw; }
.documents__title { @include shared.title; }
.documents__summary { @include shared.summary; }
.documents__item { background: #edeeec; margin-bottom: 8px; border-radius: 8px; padding: 0 2vw; }
.documents__item[open] { .documents__summary { &::before { content: '−'; } } }
.documents__file { display: flex; justify-content: space-between; gap: 18px; padding: 18px; border-top: 1px solid white; &:hover { color: var(--blue); } }
</style>
