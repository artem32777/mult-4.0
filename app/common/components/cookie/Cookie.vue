<script setup lang="ts">
import { computed } from 'vue'
import { useCookie } from '#imports'
import { useRoute } from '~/common/utils/router'
import Button from '~/common/components/ui/Button/Button.vue'

const route = useRoute()
const accepted = useCookie<boolean>('cookie-accepted', { maxAge: 31536000 })
const visible = computed(() => !accepted.value && !/^\/(about|policy)(\/|$)/.test(route.path))
</script>

<template>
	<div
		v-if="visible"
		class="cookies"
	>
		<p>Мы используем файлы cookie. Продолжая пользоваться сайтом, вы соглашаетесь <NuxtLink to="/policy">с использованием файлов cookie.</NuxtLink></p>
		<Button
			size="small"
			@click="accepted = true"
		>
			Принимаю
		</Button>
	</div>
</template>

<style scoped lang="scss">
.cookies {
	position: fixed;
	z-index: $z-footer;
	bottom: 2vw;
	left: 50%;
	transform: translateX(-50%);
	width: min(92%, max(540px, 39.4vw));
	display: flex;
	align-items: center;
	gap: 20px;
	padding: 1.5vw 3vw;
	border-radius: 6px;
	background: #1b1b1b;
	color: white;
	font-size: clamp(12px, .95vw, 26px);
	@media (max-width: $sm) { padding: 14px; gap: 12px; }
}
</style>
