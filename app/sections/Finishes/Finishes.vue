<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'
import { computed, ref } from 'vue'
import { ApartmentTour } from '~/modules/tour'
import type { InternalApi } from 'nitropack/types'
import { iconNames } from '~/modules/svg-icon'
import Button from '~/common/components/ui/Button/Button.vue'
import Tabs from '~/common/components/ui/Tabs/Tabs.vue'

type Photo = InternalApi['/api/home']['get']['finishes'][number] & { planoplan?: string, finishGroupId?: number }
const props = defineProps<{ finishes: Photo[] }>()

const key = (photo: Photo) => photo.finishGroupId ? 'group-' + photo.finishGroupId : photo.name
const variants = computed(() => Array.from(new Map(props.finishes.map(item => [key(item), item.name])), ([value, label]) => ({ value, label })))
const finish = ref(variants.value[0]?.value ?? '')
const photos = computed(() => props.finishes.filter(item => key(item) === finish.value))
const current = ref(0)
const interior = computed(() => photos.value[current.value])
function switchPhoto(index: number) {
	current.value = index
	point.value = 0
}
const point = ref(0)
</script>

<template>
	<section
		v-if="interior"
		id="otdelka"
		class="finishes"
	>
		<h2 class="finishes__title">
			Варианты<br>отделок
		</h2>
		<Tabs
			v-model="finish"
			:items="variants"
			@update:model-value="switchPhoto(0)"
		/>
		<div
			v-if="photos.length > 1"
			class="finishes__photos"
		>
			<button
				v-for="(photo, index) in photos"
				:key="index"
				type="button"
				:aria-pressed="current === index"
				:aria-label="'Фото ' + (index + 1)"
				@click="switchPhoto(index)"
			>
				<Media
					:src="photo.image"
					alt=""
				/>
			</button>
		</div>
		<div class="finishes__preview">
			<Media
				class="finishes__scene"
				:src="interior.image"
				:alt="interior.name"
			/>
			<Button
				v-for="(pin, i) in interior.points"
				:key="pin.title"
				class="finishes__pin"
				:style="{ left: pin.x + '%', top: pin.y + '%' }"
				:aria-label="pin.title"
				:aria-pressed="point === i"
				:variant="point === i ? 'primary' : 'on-media'"
				:icon-left="iconNames.plus"
				@click="point = i"
			/>
		</div>
		<p
			class="finishes__subtitle"
			aria-live="polite"
		>
			{{ interior.points[point]?.title }}
		</p>
		<ApartmentTour
			v-if="interior.planoplan"
			:key="interior.planoplan"
			:uid="interior.planoplan"
			:title="interior.name"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.finishes { margin: var(--section-gap) 5.55vw; }
.finishes__title { @include shared.title; }
.finishes__subtitle { @include shared.subtitle; }
.finishes__scene { @include shared.scene; }
.finishes__preview { position: relative; }
.finishes__photos {
	display: flex;
	gap: 12px;
	margin-block: 16px;
	overflow: auto;
	button { flex: 0 0 96px; padding: 3px; border: 2px solid transparent; }
	button[aria-pressed=true] { border-color: var(--blue); }
}
.finishes__pin { position: absolute; transform: translate(-50%, -50%); }
</style>
