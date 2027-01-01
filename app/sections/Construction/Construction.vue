<script setup lang="ts">
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'
import ProgressList from './components/ProgressList.vue'
</script>

<template>
	<section
		id="construction"
		class="construction"
	>
		<h2 class="construction__title">
			Ход строительства <ButtonLink href="/progress">
				Смотреть все
			</ButtonLink>
		</h2>
		<ProgressList preview />
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.construction { margin: var(--section-gap) 5.55vw; }
.construction__title { @include shared.title; }
</style>
