<script setup lang="ts">
import { ref, useTemplateRef, type Component } from 'vue'
import type { PageSection } from '~~/types/Page/PageResponse.ts'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'
import { TourModal } from '~/modules/tour'
import Catalog from '~/sections/Catalog/Catalog.vue'
import News from '~/sections/News/News.vue'
import Progress from '~/sections/Progress/Progress.vue'
import Header from '~/sections/Header/Header.vue'
import Footer from '~/sections/Footer/Footer.vue'
import Hero from '~/sections/Hero/Hero.vue'
import ApartmentSearch from '~/sections/ApartmentSearch/ApartmentSearch.vue'
import ProjectOverview from '~/sections/ProjectOverview/ProjectOverview.vue'
import ProjectIntro from '~/sections/ProjectIntro/ProjectIntro.vue'
import ProjectGallery from '~/sections/ProjectGallery/ProjectGallery.vue'
import ProjectVideo from '~/sections/ProjectVideo/ProjectVideo.vue'
import Benefits from '~/sections/Benefits/Benefits.vue'
import BuildingView from '~/sections/BuildingView/BuildingView.vue'
import ApartmentCollections from '~/sections/ApartmentCollections/ApartmentCollections.vue'
import Finishes from '~/sections/Finishes/Finishes.vue'
import Construction from '~/sections/Construction/Construction.vue'
import VirtualTour from '~/sections/VirtualTour/VirtualTour.vue'
import NewsPreview from '~/sections/NewsPreview/NewsPreview.vue'
import Location from '~/sections/Location/Location.vue'
import Purchase from '~/sections/Purchase/Purchase.vue'
import Documents from '~/sections/Documents/Documents.vue'
import Offices from '~/sections/Offices/Offices.vue'
import HomeLayouts from '~/sections/HomeLayouts/HomeLayouts.vue'
import TextSection from '~/sections/TextSection/TextSection.vue'

const registry: Record<string, Component> = {
	ApartmentCollections,
	ApartmentSearch,
	Benefits,
	BuildingView,
	Catalog,
	Construction,
	Documents,
	Finishes,
	Footer,
	Header,
	Hero,
	HomeLayouts,
	Location,
	News,
	NewsPreview,
	Offices,
	Progress,
	ProjectGallery,
	ProjectIntro,
	ProjectOverview,
	ProjectVideo,
	Purchase,
	TextSection,
	VirtualTour,
}

defineProps<{ sections: PageSection[] }>()

const callback = ref(false)
const tourModal = useTemplateRef('tourModal')
</script>

<template>
	<component
		:is="registry[section.name]"
		v-for="section in sections"
		v-bind="{ ...section.settings, ...section.content }"
		:id="section.id"
		:key="section.id"
		@tour="tourModal?.open($event)"
		@callback="callback = true"
	/>
	<Modal
		v-model="callback"
		title="Заказать консультацию"
		subtitle="Оставьте имя и номер телефона"
		variant="fullscreen-mobile"
	>
		<template #content>
			<CallbackForm />
		</template>
	</Modal>
	<TourModal ref="tourModal" />
</template>
