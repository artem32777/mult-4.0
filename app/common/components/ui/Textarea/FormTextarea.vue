<script setup lang="ts">
import FormField, { type FormFieldProps } from '~/modules/form/components/FormField.vue'
import type { TextareaProps } from './Textarea.types.ts'
import Textarea from './Textarea.vue'

const props = defineProps<TextareaProps & FormFieldProps>()
</script>

<template>
	<FormField
		v-slot="{ handleChange }"
		:name="name"
		:label="label"
		:hint="hint"
	>
		<Textarea
			v-bind="props"
			@update:model-value="handleChange"
		/>
	</FormField>
</template>
