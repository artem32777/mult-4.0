<script setup lang="ts">
import FlatCatalog from '~/modules/premises/components/FlatCatalog.vue'
</script>

<template>
	<section
		id="poisk"
		class="apartment-search"
	>
		<FlatCatalog preview />
	</section>
</template>

<style scoped lang="scss">
.apartment-search { margin: var(--section-gap) 5.55vw; }
</style>
