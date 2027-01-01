<script setup lang="ts">
import { ref, watch } from 'vue'

type Item = { href: string, label: string, children?: Item[], marked?: boolean, device?: string, newTab?: boolean }
const props = defineProps<{ items: Item[], nested?: boolean, reset: number }>()
const emit = defineEmits<{ navigate: [] }>()
const expanded = ref(-1)
watch(() => props.reset, () => {
	expanded.value = -1
})
</script>

<template>
	<ul
		:class="{ branch: true, nested }"
		@keydown.esc="expanded = -1"
	>
		<li
			v-for="(item, i) of items"
			:key="i"
			:class="item.device"
		>
			<div class="branch-link">
				<NuxtLink
					:to="item.href"
					:target="item.newTab ? '_blank' : undefined"
					:rel="item.newTab ? 'noopener noreferrer' : undefined"
					:class="{ marked: item.marked }"
					@click="emit('navigate')"
				>
					{{ item.label }}
				</NuxtLink>
				<button
					v-if="item.children?.length"
					type="button"
					:aria-label="'Подменю «' + item.label + '»'"
					:aria-expanded="expanded === i"
					@click="expanded = expanded === i ? -1 : i"
				>
					⌄
				</button>
			</div>
			<MenuBranch
				v-if="expanded === i && item.children?.length"
				nested
				:items="item.children"
				:reset="reset"
				@navigate="emit('navigate')"
			/>
		</li>
	</ul>
</template>

<style scoped lang="scss">
.branch {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 1.4vw;
	list-style: none;
	margin: 0;
	padding: 0;
	li { position: relative; }
	.marked { color: var(--blue); }
	button {
		color: inherit;
		border: none;
		background: transparent;
		cursor: pointer;
		font-size: 19px;
		line-height: 1;
		padding: 0 6px 6px;
		&[aria-expanded=true] { transform: rotate(180deg); }
	}
}
.branch-link { display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.nested {
	display: grid;
	gap: 14px;
	position: absolute;
	top: calc(100% + 12px);
	left: 0;
	z-index: 1;
	width: 285px;
	max-height: 65vh;
	overflow: auto;
	padding: 18px;
	border-radius: 12px;
	background: var(--surface);
	color: var(--text);
	box-shadow: 0 8px 32px #0002;
}
.nested .nested {
	position: static;
	padding: 12px 0 0 15px;
	width: auto;
	box-shadow: none;
	font-weight: 400;
}
@media (min-width: ($lg + 1px)) {
	.mobile { display: none; }
	.branch:not(.nested) > li:nth-last-child(-n+2) > .nested { left: auto; right: 0; }
}
@media (max-width: $lg) {
	.desktop { display: none; }
	.branch { display: grid; gap: 16px; }
	.nested {
		width: auto;
		position: static;
		padding: 14px 0 0 12px;
		box-shadow: none;
		max-height: none;
	}
}
</style>
