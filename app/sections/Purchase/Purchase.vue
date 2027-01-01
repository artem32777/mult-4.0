<script setup lang="ts">
import type { InternalApi } from 'nitropack/types'
import Button from '~/common/components/ui/Button/Button.vue'
import MortgageCalculator from './components/MortgageCalculator.vue'

defineProps<{
	purchase: InternalApi['/api/home']['get']['purchase']
	banks: InternalApi['/api/home']['get']['banks']
}>()
const emit = defineEmits<{ callback: [] }>()
</script>

<template>
	<section
		id="how-buy"
		class="purchase"
	>
		<h2 class="purchase__title">
			Как купить
		</h2>
		<details
			v-for="(variant, i) in purchase"
			:key="variant.title"
			class="purchase__item"
			:open="i === 0"
		>
			<summary class="purchase__summary">
				{{ variant.title }}
			</summary>
			<p class="purchase__copy">
				{{ variant.text }}
			</p>
			<MortgageCalculator
				v-if="variant.mode !== 'off'"
				:banks="banks"
				:list-only="variant.mode === 'list'"
			/>
			<Button @click="emit('callback')">
				Заказать консультацию
			</Button>
		</details>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.purchase { margin: var(--section-gap) var(--home-inset); }
.purchase__title { @include shared.title; }
.purchase__copy { @include shared.copy; }
.purchase__summary { @include shared.summary; }
.purchase__item { border-bottom: 1px solid #b5bdb4; padding-bottom: 16px; }
.purchase__item[open] { .purchase__summary { &::before { content: '−'; } } }
</style>
