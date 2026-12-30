<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod'
import { Form } from 'vee-validate'
import { z } from 'zod'
import { FormCheckbox, VRule } from '~/modules/form'

const validationSchema = toTypedSchema(z.object({
	agreement: VRule.checkbox(),
}))
</script>

<template>
	<Form :validation-schema="validationSchema">
		<FormCheckbox
			name="agreement"
			label="Согласие"
		>
			Согласен с условиями
		</FormCheckbox>
	</Form>
</template>
