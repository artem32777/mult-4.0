<script setup lang="ts">
import Media from '~/common/components/ui/Media/Media.vue'

const footer = defineProps<{
	logo: string
	copyright: string
	disclaimer: string
}>()
</script>

<template>
	<footer class="site-footer">
		<div class="site-footer__developer">
			<Media
				class="site-footer__logo"
				:src="footer.logo"
				alt="Инвест Строй"
			/>
			<p>{{ footer.copyright }}</p>
		</div>
		<div>
			<div class="site-footer__links">
				<NuxtLink to="/policy">Политика конфиденциальности</NuxtLink>
				<NuxtLink to="/policy/agreement">Обработка персональных данных</NuxtLink>
			</div>
			<p class="site-footer__disclaimer">
				{{ footer.disclaimer }}
			</p>
		</div>
		<a
			href="https://multi.kelnik.ru/"
			target="_blank"
			rel="noopener"
		>
			<Media
				class="site-footer__author"
				src="/images/home/kelnik.svg"
				alt="Келник"
			/>
		</a>
	</footer>
</template>

<style scoped lang="scss">
.site-footer {
	display: grid;
	grid-template-columns: 6fr 18fr 4fr;
	gap: 5.555vw;
	padding: 4.2vw 5.555vw;
	font-size: clamp(12px, 1vw, 22px);
	@media (max-width: $md) { grid-template-columns: 1fr; gap: 24px; padding-block: 36px; }
}
.site-footer__developer { display: grid; align-content: space-between; gap: 18px; }
.site-footer__logo { width: min(100%, 306px); @media (max-width: $md) { width: 120px; } }
.site-footer__links { display: flex; flex-wrap: wrap; gap: 10px 24px; margin-bottom: 20px; }
.site-footer__disclaimer { color: #81847d; font-size: clamp(11px, .8vw, 18px); }
.site-footer__author { margin-left: auto; width: min(100%, 144px); @media (max-width: $md) { margin: 0; } }
.site-footer {
	:deep(a) {
		color: inherit;
		text-decoration: none;
		&:hover { text-decoration: underline; }
	}
}
</style>
