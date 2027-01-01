<script setup lang="ts">
import YandexMap from '~/common/components/YandexMap.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import type { InternalApi } from 'nitropack/types'
import ButtonLink from '~/common/components/ui/ButtonLink/ButtonLink.vue'

defineProps<{
	offices: InternalApi['/api/home']['get']['offices']
	socials: InternalApi['/api/home']['get']['socials']
	officePoints: string
}>()
</script>

<template>
	<section
		id="contact"
		class="offices"
	>
		<h2 class="offices__title">
			Контакты: офисы <span class="offices__socials"><a
				v-for="social in socials"
				:key="social.name"
				:href="social.href"
			><Media
				class="offices__icon"
				:src="social.image"
				:alt="social.name"
			/></a></span>
		</h2>
		<div class="offices__grid">
			<div
				v-for="office in offices"
				:key="office.title"
			>
				<h3 class="offices__subtitle">
					{{ office.title }}
				</h3>
				<p>{{ office.address }}</p>
				<a
					v-if="office.phone"
					class="offices__link"
					:href="'tel:' + office.phone.replace(/[^+\d]/g, '')"
				>{{ office.phone }}</a>
				<p
					v-for="hours in office.schedule"
					:key="hours.day"
				>
					{{ hours.day }}: {{ hours.time }}
				</p>
				<a
					v-if="office.email"
					class="offices__link"
					:href="'mailto:' + office.email"
				>{{ office.email }}</a>
				<ButtonLink
					v-if="office.address"
					:href="office.route || 'https://yandex.ru/maps/?text=' + encodeURIComponent(office.address)"
				>
					Проложить маршрут
				</ButtonLink>
			</div>
		</div>
		<YandexMap
			class="offices__map"
			:center="[30.545178, 59.829409]"
			:zoom="13"
			:points="officePoints.split('~')"
			title="Карта проезда"
		/>
	</section>
</template>

<style scoped lang="scss">
@use '../shared' as shared;

.offices { margin: var(--section-gap) var(--home-inset); }
.offices__title { @include shared.title; }
.offices__subtitle { @include shared.subtitle; }
.offices__map { @include shared.map; }
.offices__grid {
	display: grid;
	grid-template-columns: 1fr 1fr;
	gap: 4vw;
	@media (max-width: $sm) { grid-template-columns: 1fr; }
}
.offices__icon { width: 34px; aspect-ratio: 1; }
.offices__socials { @include shared.controls; }
.offices__link { display: block; color: var(--blue); margin-block: 12px; overflow-wrap: anywhere; }
</style>
