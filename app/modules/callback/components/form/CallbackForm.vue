<script setup lang="ts">
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import Button from '~/common/components/ui/Button/Button.vue'
import { FormInput, FormPhoneInput, VRule } from '~/modules/form'
import CallbackFormStatus from './CallbackFormStatus.vue'
import { useApiFetch } from '~/common/composables/useApiFetch'
import { computed } from 'vue'

const props = defineProps<{ unitId?: string }>()

const { handleSubmit, isSubmitting, values } = useForm({
	validationSchema: toTypedSchema(z.object({
		name: VRule.name(),
		phone: VRule.phone(),
	})),
})

const { execute, status, clear } = useApiFetch('/callback', {
	method: 'POST',
	body: computed(() => ({ ...values, unitId: props.unitId })),
	immediate: false,
})

const submit = handleSubmit(() => execute())
</script>

<template>
	<div class="callback-form">
		<form
			class="callback-form__form"
			@submit="submit"
		>
			<FormInput
				name="name"
				placeholder="Имя"
				:disabled="isSubmitting"
			/>

			<FormPhoneInput
				name="phone"
				:disabled="isSubmitting"
			/>

			<Button
				class="callback-form__submit"
				type="submit"
				:disabled="isSubmitting"
			>
				Отправить
			</Button>
		</form>

		<CallbackFormStatus
			:status="status"
			@close="clear"
		/>
	</div>
</template>

<style scoped lang="scss">
.callback-form {
	position: relative;
	overflow: hidden;
}

.callback-form__form {
	display: flex;
	flex-direction: column;
	gap: 16px;
}

.callback-form__submit {
	width: 100%;
	margin-top: 8px;
}
</style>
