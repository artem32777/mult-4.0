<script setup lang="ts">
import { useScriptTag } from '@vueuse/core'
import { ref, shallowRef } from 'vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import type { Tour } from '../types'

const isOpen = ref(false)
const activeTour = shallowRef<Tour>()

function open(tour: Tour) {
	activeTour.value = tour
	isOpen.value = true
}

defineExpose({ open })

const { load } = useScriptTag('https://widget.planoplan.com/etc/multiwidget/release/v4/static/js/main.js?v=2', () => {}, { manual: true })
async function initWidget(el: Element) {
	const tour = activeTour.value
	if (!tour) return

	try {
		await load()
		if (!el.isConnected || !isOpen.value) return

		const widget = (window as Window & { Planoplan?: { init: (options: Record<string, unknown>) => void } }).Planoplan
		if (!widget) throw new Error('Planoplan unavailable')
		widget.init({ uid: tour.uid, el, lang: 'ru', width: '100%', height: '100%' })
	} catch {
		el.textContent = 'Тур временно недоступен. Посмотрите фотографии в галерее проекта.'
	}
}
</script>

<template>
	<Modal
		v-model="isOpen"
		title="Виртуальная прогулка"
		:subtitle="activeTour?.title"
		variant="fullscreen-mobile"
	>
		<template #content>
			<div
				class="tour-frame"
				@vue:mounted="initWidget($event.el)"
			/>
		</template>
	</Modal>
</template>

<style scoped lang="scss">
.tour-frame { height: 65vh; }
</style>
