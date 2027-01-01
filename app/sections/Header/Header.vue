<script setup lang="ts">
import MenuBranch from './MenuBranch.vue'
import Media from '~/common/components/ui/Media/Media.vue'
import { ref, watch } from 'vue'
import { useRoute } from '~/common/utils/router'
import { useFavoriteStore } from '~/modules/premises/stores/favoriteStore'
import { Icon, iconNames } from '~/modules/svg-icon'
import Button from '~/common/components/ui/Button/Button.vue'
import Modal from '~/common/components/ui/Modal/Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'

const header = defineProps<{
	logoSrc: string
	menuItems: InstanceType<typeof MenuBranch>['$props']['items']
	phone: string
}>()

const route = useRoute()
const favorites = useFavoriteStore()
const menu = ref(false)
const reset = ref(0)
function close() {
	menu.value = false
	reset.value++
}
function blur(event: FocusEvent) {
	if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) close()
}
watch(() => route.fullPath, close)
</script>

<template>
	<header
		class="site-header"
		@focusout="blur"
		@keydown.esc="close"
	>
		<NuxtLink
			to="/"
			class="site-header__logo"
		>
			<Media
				:src="header.logoSrc"
				alt="Берёзка"
				loading="eager"
			/>
		</NuxtLink>
		<nav
			class="site-header__nav"
			:class="{ 'site-header__nav--open': menu }"
			aria-label="Главное меню"
		>
			<MenuBranch
				:items="header.menuItems"
				:reset="reset"
				@navigate="close"
			/>
		</nav>
		<a
			class="site-header__phone"
			:href="'tel:' + header.phone.replace(/[^+0-9]/g, '')"
		>{{ header.phone }}</a>
		<Modal
			title="Заказать звонок"
			subtitle="Оставьте имя и номер телефона"
			variant="fullscreen-mobile"
		>
			<template #trigger>
				<Button
					size="small"
					variant="primary"
				>
					Заказать звонок
				</Button>
			</template>
			<template #content>
				<CallbackForm />
			</template>
		</Modal>
		<NuxtLink
			class="site-header__favorite"
			to="/favorite"
			aria-label="Избранное"
		>
			<Icon
				:name="iconNames.heart"
				:size="20"
			/>
			<span v-if="favorites.favoriteSet.size">{{ favorites.favoriteSet.size }}</span>
		</NuxtLink>
		<Button
			class="site-header__toggle"
			variant="secondary"
			:aria-expanded="menu"
			aria-label="Меню"
			:icon-left="menu ? iconNames['x-close'] : iconNames['menu-01']"
			@click="menu ? close() : menu = true"
		/>
	</header>
</template>

<style scoped lang="scss">
.site-header {
	position: relative;
	z-index: $z-main;
	display: flex;
	align-items: center;
	gap: clamp(10px, 1.4vw, 28px);
	padding: 8px 2.78%;
	font-size: 14px;
	font-weight: 600;
	border-bottom: 1px solid var(--border-muted);
	@media (max-width: $xs) { gap: 6px; }
}

.site-header__logo { width: 60px; margin-right: auto; line-height: 0; }
.site-header__nav {
	display: flex;
	flex-wrap: wrap;
	gap: 1.4vw;
	margin-right: auto;
	@media (max-width: $lg) {
		display: none;
		position: absolute;
		top: 100%;
		right: 3%;
		max-height: 78dvh;
		max-width: 94%;
		overflow: auto;
		padding: 24px;
		border-radius: 8px;
		flex-direction: column;
		gap: 16px;
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 8px 32px #0002;
	}
}
.site-header__nav--open { display: flex; }
.site-header__phone {
	white-space: nowrap;
	color: inherit;
	text-decoration: none;
	@media (max-width: $sm) { display: none; }
}
.site-header__favorite { display: flex; align-items: center; gap: 3px; color: inherit; text-decoration: none; }
.site-header__toggle {
	@media (min-width: ($lg + 1px)) { display: none; }
}
.site-header__nav {
	:deep(a) {
		color: inherit;
		text-decoration: none;
		&:hover { text-decoration: underline; }
	}
}
</style>
