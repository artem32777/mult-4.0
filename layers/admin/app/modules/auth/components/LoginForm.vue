<script setup lang="ts">
import { useForm } from 'vee-validate'
import { FetchError } from 'ofetch'
import { z } from 'zod'
import { ref } from 'vue'
import { toTypedSchema } from '@vee-validate/zod'
import AdminIcon from '../../content/AdminIcon.vue'
import { useAuthStore } from '#layers/admin/app/modules/auth/stores/authStore'
import { navigateTo, useRoute } from '~/common/utils/router'

const { handleSubmit, isSubmitting, defineField, errors } = useForm({
	validationSchema: toTypedSchema(
		z.object({
			email: z.string().email('Введите корректный email'),
			password: z.string().min(1, 'Введите пароль'),
		}),
	),
})

const [email] = defineField('email')
const [password] = defineField('password')
const show = ref(false)
const authStore = useAuthStore()
const route = useRoute()
const error = ref('')

const submit = handleSubmit(async (values) => {
	error.value = ''
	try {
		await $fetch('/api/auth/sign-in/email', { method: 'POST', body: values })
		if (!(await authStore.fetchUser(true))) {
			error.value = 'Нет доступа к админке'
			return
		}
	} catch (cause) {
		if (cause instanceof FetchError && cause.data?.code === 'INVALID_ORIGIN')
			error.value = 'Вход с этого адреса запрещён. Откройте админку по адресу из BETTER_AUTH_URL.'
		else if (cause instanceof FetchError && cause.status === 401)
			error.value = 'Не удалось войти. Проверьте почту и пароль.'
		else
			error.value = 'Не удалось войти. Попробуйте ещё раз позже.'
		return
	}

	const redirect
		= typeof route.query.redirect === 'string' && /^\/admin(?:[/?#]|$)/.test(route.query.redirect)
			? route.query.redirect
			: '/admin'

	await navigateTo(redirect)
})
</script>

<template>
	<form @submit="submit">
		<label>Электронная почта<input
			v-model.trim="email"
			placeholder="name@example.ru"
			type="email"
			autocomplete="username"
			required
		></label>
		<label>Пароль<span><input
				v-model="password"
				:type="show ? 'text' : 'password'"
				autocomplete="current-password"
				placeholder="Введите пароль"
				required
			>
			<button
				type="button"
				class="view"
				:aria-label="show ? 'Скрыть пароль' : 'Показать пароль'"
				@click="show = !show"
			>
				<svg
					width="20"
					height="20"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.7"
				>
					<path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
					<circle
						cx="12"
						cy="12"
						r="3"
					/>
					<path
						v-if="show"
						d="M3 3L21 21"
					/>
				</svg></button></span></label>
		<p
			v-if="error || errors.email || errors.password"
			role="alert"
		>
			{{ error || errors.email || errors.password }}
		</p>
		<button
			type="submit"
			:disabled="isSubmitting"
		>
			{{ isSubmitting ? 'Вход…' : 'Войти' }}<AdminIcon name="arrow-right" />
		</button>
	</form>
</template>

<style scoped>
form,
label {
	display: grid;
	gap: 20px;
}
label {
	gap: 7px;
	font-size: 14px;
	font-weight: 600;
}
input,
button {
	font: inherit;
	border-radius: 7px;
	color: inherit;
}
input {
	width: 100%;
	padding: 12px 14px;
	font-weight: 400;
	background: #fff;
	border: 1px solid #d5dce7;
}
input:focus {
	outline: 2px solid #3068ed;
}
span {
	position: relative;
}
span input {
	padding-right: 44px;
}
button {
	cursor: pointer;
	display: flex;
	align-items: center;
	justify-content: center;
	gap: 10px;
	border: none;
}
.view {
	position: absolute;
	inset: 0 6px 0 auto;
	background: none;
	color: #64738d;
	padding: 8px;
}
button[type='submit'] {
	padding: 13px;
	background: #2f63df;
	color: white;
	font-weight: 600;
	margin-top: 6px;
}
button[type='submit']:hover {
	background: #2151bf;
}
p {
	color: #bc3043;
}
</style>
