<script setup lang="ts">
import { definePageMeta } from '#imports'
import AdminBrand from '../../../modules/content/AdminBrand.vue'
import LoginForm from '#layers/admin/app/modules/auth/components/LoginForm.vue'

definePageMeta({
	layout: 'admin-auth',
})
</script>

<template>
	<NuxtLayout>
		<main>
			<AdminBrand />
			<section>
				<h1>Вход в панель управления</h1>
				<LoginForm />
			</section>
			<a href="/">Перейти на сайт ↗</a>
		</main>
	</NuxtLayout>
</template>

<style scoped>
main {
	width: min(420px, 100%);
	display: grid;
	justify-items: center;
	gap: 26px;
	font:
		15px/1.45 'PtRoot',
		'Segoe UI',
		sans-serif;
	color: #1d273b;
}
section {
	padding: clamp(23px, 5vw, 36px);
	background: white;
	box-shadow: 0 10px 38px #09112625;
	border-radius: 14px;
	width: 100%;
}
h1 {
	font-size: 24px;
	line-height: 1.2;
	font-weight: 650;
	letter-spacing: -0.55px;
	margin-bottom: 26px;
}
a {
	color: #c6d1e5;
	font-size: 14px;
}
</style>
