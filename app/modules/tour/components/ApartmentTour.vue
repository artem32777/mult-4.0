<script setup lang="ts">
import { ref, watch } from 'vue'
import Button from '~/common/components/ui/Button/Button.vue'
import Spinner from '~/common/components/ui/Spinner/Spinner.vue'
import type { Tour } from '../types'

const props = defineProps<Tour & { waitForPlan?: boolean }>()
const emit = defineEmits<{ ready: [ready: boolean] }>()
const tourKey = ref(0)
const state = ref<'loading' | 'ready' | 'failed'>('loading')
const frame = ref<HTMLIFrameElement>()
let retried = false

function reloadTour() {
	if (state.value === 'failed') retried = false
	state.value = 'loading'
	tourKey.value++
}

function handleFailure() {
	if (retried) {
		state.value = 'failed'
		return
	}
	retried = true
	reloadTour()
}

// SDK загружает данные отдельно и может оставить пустой контейнер после успешного load.
watch(frame, (element, _, onCleanup) => {
	if (!element) return
	const timeout = setTimeout(handleFailure, 12000)
	onCleanup(() => clearTimeout(timeout))
	element.addEventListener('load', () => {
		const doc = element.contentDocument
		if (!doc?.getElementById('tour')) return
		function markReady() {
			clearTimeout(timeout)
			retried = false
			state.value = 'ready'
		}
		// Панорама запускается без изображения плана. В режиме плана панель
		// управления появляется раньше картинки и не гарантирует её загрузку.
		const observer = new MutationObserver(() => {
			if (!doc.querySelector('#tour button')) return
			if (!props.waitForPlan) {
				observer.disconnect()
				markReady()
				return
			}
			const image = doc.querySelector<HTMLImageElement>('#tour .pp-scene__item-image')
			if (!image?.src) return
			observer.disconnect()
			function checkImage() {
				if (frame.value !== element) return
				if (!image?.naturalWidth) return handleFailure()
				markReady()
			}
			if (image.complete) checkImage()
			else {
				image.addEventListener('load', checkImage, { once: true })
				image.addEventListener('error', checkImage, { once: true })
			}
		})
		observer.observe(doc.body, { childList: true, subtree: true, attributeFilter: ['src'] })
		onCleanup(() => observer.disconnect())
		initTour(element, doc)
	}, { once: true })
})

// У виджета квартиры и тура по кварталу разные SDK с одним глобальным именем Planoplan.
function initTour(element: HTMLIFrameElement, doc: Document) {
	// После выхода из полноэкранного тура SDK оставляет пустую область вместо превью.
	doc.addEventListener('fullscreenchange', () => {
		if (!doc.fullscreenElement) reloadTour()
	})
	const script = doc.createElement('script')
	script.src = 'https://flat3d.planoplan.com/assets/estate-widgets/planoplan.iife.js'
	script.onerror = () => {
		if (frame.value === element) handleFailure()
	}
	script.onload = () => {
		if (frame.value !== element) return
		const host = element.contentWindow as (Window & { Planoplan?: { init: (options: Record<string, unknown>) => void } }) | null
		if (!host?.Planoplan) {
			handleFailure()
			return
		}
		// На HTTP по локальному IP браузер не предоставляет randomUUID, который вызывает Planoplan.
		if (!host.crypto.randomUUID) {
			host.crypto.randomUUID = () => {
				const bytes = host.crypto.getRandomValues(new Uint8Array(16))
				bytes[6] = (bytes[6]! & 0x0f) | 0x40
				bytes[8] = (bytes[8]! & 0x3f) | 0x80
				const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
				return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
			}
		}
		host.Planoplan.init({
			el: doc.getElementById('tour'),
			uid: props.uid,
			lang: 'ru',
			width: '100%',
			height: '100%',
			primaryColor: '#45608e',
			secondaryColor: '#F4F7F7',
			textColor: '#20251e',
			backgroundColor: '#FFFFFF',
			panelsColor: '#FFFFFF',
		})
	}
	doc.head.appendChild(script)
}

watch(state, value => emit('ready', value === 'ready'))
</script>

<template>
	<div class="apartment-tour">
		<iframe
			v-if="state !== 'failed'"
			ref="frame"
			:key="tourKey"
			class="apartment-tour__frame"
			:class="{ 'apartment-tour__frame--hidden': state !== 'ready' }"
			:title="'Тур по квартире · ' + title"
			allow="fullscreen; clipboard-write"
			srcdoc="<!doctype html><body style='margin:0'><div id='tour' style='height:100vh'></div></body>"
		/>
		<Spinner
			v-if="state === 'loading'"
			label="Загрузка тура"
			size="l"
		/>
		<slot
			v-if="state === 'failed'"
			name="fallback"
			:retry="reloadTour"
		>
			<Button @click="reloadTour">
				Загрузить тур повторно
			</Button>
		</slot>
	</div>
</template>

<style scoped lang="scss">
.apartment-tour {
	display: grid;
	place-items: center;
	width: 100%;
	height: 100%;
	position: relative;
}
.apartment-tour__frame {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	border: none;
}
.apartment-tour__frame--hidden { visibility: hidden; }
</style>
