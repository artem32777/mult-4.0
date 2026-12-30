<script setup lang="ts">
import StoryGrid from '@@/.storybook/components/StoryGrid.vue'
import StoryGridItem from '@@/.storybook/components/StoryGridItem.vue'
import StoryGridRow from '@@/.storybook/components/StoryGridRow.vue'
import StoryGridSection from '@@/.storybook/components/StoryGridSection.vue'
import { badgeSizes, badgeVariants } from '../Badge.types.ts'
import Badge from '../Badge.vue'

withDefaults(defineProps<{
	text?: string
}>(), {
	text: '3',
})
</script>

<template>
	<StoryGrid>
		<StoryGridSection
			v-for="variant in badgeVariants"
			:key="variant"
			:title="variant"
		>
			<StoryGridRow>
				<StoryGridItem
					v-for="size in badgeSizes"
					:key="size"
					:title="size"
				>
					<Badge
						:variant="variant"
						:size="size"
						:text="text"
					/>
				</StoryGridItem>
			</StoryGridRow>
		</StoryGridSection>
	</StoryGrid>
</template>
