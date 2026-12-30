<script setup lang="ts">
import Modal from '../Modal.vue'
import CallbackForm from '~/modules/callback/components/form/CallbackForm.vue'
import Button from '~/common/components/ui/Button/Button.vue'
</script>

<template>
	<Modal title="Заказать звонок">
		<template #trigger>
			<slot>
				<Button>Позвоните мне</Button>
			</slot>
		</template>

		<template #content>
			<CallbackForm />
		</template>
	</Modal>
</template>
