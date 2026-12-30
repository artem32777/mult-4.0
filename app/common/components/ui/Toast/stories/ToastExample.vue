<script setup lang="ts">
import { useNuxtApp } from '#imports'
import Button from '~/common/components/ui/Button/Button.vue'

const { $toast } = useNuxtApp()
</script>

<template>
	<Button @click="$toast('Уведомление отправлено')">
		Показать уведомление
	</Button>
</template>
