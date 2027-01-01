<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string }>()
const blocks = computed(() => {
	const result: { list: boolean, lines: string[] }[] = []
	let current: typeof result[number] | undefined
	for (const line of props.text.split(/\r?\n/)) {
		if (!line.trim()) {
			current = undefined
			continue
		}
		const list = line.startsWith('• ')
		if (!current || current.list !== list) {
			current = { list, lines: [] }
			result.push(current)
		}
		current.lines.push(list ? line.slice(2) : line)
	}
	return result
})
</script>

<template>
	<div class="article-body">
		<template
			v-for="(block, index) in blocks"
			:key="index"
		>
			<ul v-if="block.list">
				<li
					v-for="(line, i) in block.lines"
					:key="i"
				>
					{{ line }}
				</li>
			</ul>
			<p v-else>
				{{ block.lines.join('\n') }}
			</p>
		</template>
	</div>
</template>

<style scoped>
.article-body { line-height: 1.65; overflow-wrap: anywhere; }
.article-body > * + * { margin-top: 1em; }
ul { padding-left: 1.5em; list-style: disc; }
p { white-space: pre-line; }
</style>
