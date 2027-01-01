<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from '~/common/utils/router'
import { useFetch, createError } from '#imports'

const route = useRoute()
const url = '/api/forms/' + encodeURIComponent(String(route.params.slug))
const { data: form } = await useFetch<import('#shared/site').Data<'forms'>>(url)
if (!form.value) throw createError({ statusCode: 404 })
const values = ref<Record<string, string>>({})
const pending = ref(false)
const message = ref('')
async function send() {
	pending.value = true
	try {
		await $fetch(url, { method: 'POST', body: values.value })
		values.value = {}
		message.value = 'Спасибо! Заявка принята.'
	} catch {
		message.value = 'Проверьте поля и попробуйте ещё раз.'
	} finally {
		pending.value = false
	}
}
</script>

<template>
	<main v-if="form">
		<h1>{{ form.title }}</h1>
		<form @submit.prevent="send">
			<label
				v-for="field in form.fields"
				:key="field.key"
			>
				{{ field.title }}
				<textarea
					v-if="field.type === 'textarea'"
					v-model="values[field.key]"
					:required="field.required"
				/>
				<input
					v-else
					v-model="values[field.key]"
					:type="field.type === 'phone' ? 'tel' : field.type"
					:required="field.required"
				>
			</label>
			<button :disabled="pending">
				Отправить
			</button>
			<p role="status">
				{{ message }}
			</p>
		</form>
	</main>
</template>

<style scoped>
main {
	max-width: 580px;
	margin: 8vh auto;
	padding: 20px;
	font-size: 17px;
}
form,
label {
	display: grid;
	gap: 14px;
	margin: 16px 0;
}
input,
textarea,
button {
	border: 1px solid #afbdc9;
	border-radius: 8px;
	padding: 14px;
	font: inherit;
}
button {
	background: #164e94;
	color: white;
}
</style>
