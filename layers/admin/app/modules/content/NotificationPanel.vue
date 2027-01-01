<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const load = () => $fetch('/api/admin/notifications')
const state = ref(await load())
const selected = ref(0)
const item = computed(() => state.value.forms.find(f => f.formId === selected.value)!)
const recipients = ref('')
const busy = ref(false)
const message = ref('')
watch(item, value => {
	recipients.value = value.recipients.join('\n')
	message.value = ''
}, { immediate: true })
async function save() {
	busy.value = true
	try {
		const saved = await $fetch('/api/admin/notifications', { method: 'POST', body: {
			...item.value, recipients: recipients.value.split(/[,;\s]+/).filter(Boolean),
		} })
		Object.assign(item.value, saved)
		recipients.value = saved.recipients.join('\n')
		message.value = 'Сохранено'
	} catch (error) {
		message.value = (error as { statusCode?: number }).statusCode === 409
			? 'Настройки изменились. Обновите страницу.'
			: 'Проверьте тему и адреса получателей.'
	} finally {
		busy.value = false
	}
}
</script>

<template>
	<form
		class="adm-panel notification"
		@submit.prevent="save"
	>
		<strong>Уведомления о заявках</strong>
		<p>SMTP {{ state.enabled ? 'включён' : 'выключен' }} · MacroCRM {{ state.crm ? 'включена' : 'выключена' }}</p>
		<label>Форма
			<select
				v-model="selected"
				:disabled="busy"
			>
				<option
					v-for="form in state.forms"
					:key="form.formId"
					:value="form.formId"
				>{{ form.title }} · № {{ form.formId }}</option>
			</select>
		</label>
		<label>Тема письма<input
			v-model.trim="item.subject"
			maxlength="255"
			required
		></label>
		<label>Получатели, по одному адресу в строке<textarea
			v-model="recipients"
			rows="3"
			:required="item.active"
		/></label>
		<label><input
			v-model="item.active"
			type="checkbox"
		> Отправлять при включённом SMTP</label>
		<div>
			<button
				type="submit"
				class="primary"
				:disabled="busy"
			>
				Сохранить
			</button> <span role="status">{{ message }}</span>
		</div>
	</form>
</template>

<style scoped>
.notification { padding: 22px; display: grid; gap: 14px; margin-bottom: 20px; }
.notification label { display: block; max-width: 640px; }
.notification p { margin: 0; color: var(--adm-muted); }
.notification :is(select, textarea, input:not([type=checkbox])) { display: block; width: 100%; margin-top: 6px; }
</style>
