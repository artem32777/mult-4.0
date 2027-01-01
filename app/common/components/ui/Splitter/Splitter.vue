<script setup lang="ts">
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from 'reka-ui'
import { ref, watch } from 'vue'

const props = defineProps<{
	label: string
	defaultSize: number
	minSize: number
	maxSize: number
	/** Временно фиксирует ширину первой панели в пикселях без размонтирования содержимого. */
	fixedSize?: number
}>()

const emit = defineEmits<{ resize: [width: number] }>()
const panel = ref<InstanceType<typeof SplitterPanel>>()
const width = ref(props.defaultSize)

watch(() => props.fixedSize, (size) => {
	if (size === undefined) panel.value?.resize(width.value)
}, { flush: 'post' })

function onResize(size: number) {
	if (props.fixedSize !== undefined) return
	width.value = Math.round(size)
	emit('resize', width.value)
}
</script>

<template>
	<SplitterGroup
		class="splitter"
		direction="horizontal"
		:keyboard-resize-by="1"
		style="height: auto; overflow: visible"
	>
		<SplitterPanel
			ref="panel"
			class="splitter-panel"
			size-unit="px"
			:default-size="defaultSize"
			:min-size="minSize"
			:max-size="maxSize"
			:style="{ overflow: 'visible', flex: '0 0 ' + (fixedSize ?? width) + 'px' }"
			@resize="onResize"
		>
			<slot name="start" />
		</SplitterPanel>
		<SplitterResizeHandle
			v-show="fixedSize === undefined"
			:disabled="fixedSize !== undefined"
			class="splitter-handle"
			:aria-label="label"
			:title="label"
		/>
		<SplitterPanel
			class="splitter-panel"
			style="overflow: visible"
		>
			<slot />
		</SplitterPanel>
	</SplitterGroup>
</template>

<style scoped lang="scss">
.splitter-panel {
	min-width: 0;
}
.splitter-handle {
	position: relative;
	flex: 0 0 8px;
	margin-inline: -4px;
	cursor: ew-resize;
	z-index: 1;
	&::before,
	&::after {
		content: '';
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
		border-radius: 4px;
	}
	&::before {
		inset-block: 0;
		width: 2px;
	}
	&::after {
		top: calc(50% - 18px);
		width: 4px;
		height: 36px;
		background: var(--splitter-grip, #94a3b8);
	}
	&:hover,
	&:focus-visible,
	&[data-state='drag'] {
		&::before,
		&::after {
			background: var(--splitter-active, #5289ff);
		}
	}
}
</style>
