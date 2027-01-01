<script setup lang="ts">
import { computed, ref } from 'vue'

import NotificationPanel from './NotificationPanel.vue'

defineProps<{ grants: string[], owner: boolean }>()
const settings = ref(false)
const load = () => $fetch('/api/admin/leads')
const rows = ref(await load())
const search = ref('')
const status = ref('')
const form = ref('')
const deliveries = {
	disabled: 'Выключена',
	pending: 'Ожидание',
	no_phone: 'Нет телефона',
	accepted: 'Принята',
	failed: 'Ошибка',
	unknown: 'Нет подтверждения',
}
const filtered = computed(() =>
	rows.value.filter(
		(r) =>
			(!status.value || status.value === r.status)
			&& (!form.value || r.form === form.value)
			&& [r.name, r.phone, r.note, r.remoteId, ...Object.values(r.details)]
				.join(' ')
				.toLowerCase()
				.includes(search.value.toLowerCase()),
	),
)
const busy = ref(false)
const message = ref('')
async function refresh() {
	rows.value = await load()
}
async function save(row: (typeof rows.value)[number], action: 'write' | 'delete') {
	if (action === 'delete' && !window.confirm('Удалить заявку?')) return
	busy.value = true
	try {
		await $fetch('/api/admin/leads', { method: 'POST', body: { ...row, action } })
		if (action === 'delete') rows.value = rows.value.filter((r) => r.id !== row.id)
		else row.version++
		message.value = 'Сохранено'
	} catch {
		message.value = 'Не удалось сохранить. Обновите список.'
	} finally {
		busy.value = false
	}
}
</script>

<template>
	<section>
		<div class="adm-heading">
			<h1>Заявки</h1>
			<span class="adm-count">{{ rows.length }}</span>
			<button
				v-if="owner"
				:aria-expanded="settings"
				@click="settings = !settings"
			>
				Уведомления
			</button>
		</div>
		<NotificationPanel v-if="owner && settings" />
		<div class="adm-simple">
			<div class="row">
				<select
					v-model="form"
					aria-label="Форма"
				>
					<option value="">
						Все формы
					</option>
					<option
						v-for="slug in new Set(rows.map((r) => r.form))"
						:key="slug"
						:value="slug"
					>
						{{ slug }}
					</option>
				</select>
				<select
					v-model="status"
					aria-label="Фильтр по статусу"
				>
					<option value="">
						Все статусы
					</option>
					<option value="new">
						Новая
					</option>
					<option value="work">
						В работе
					</option>
					<option value="done">
						Закрыта
					</option>
				</select>
				<input
					v-model="search"
					type="search"
					placeholder="Имя или телефон"
				><button @click="refresh">
					Обновить
				</button>
			</div>
			<p role="status">
				{{ message }}
			</p>
			<p v-if="!filtered.length">
				{{ rows.length ? 'Заявки не найдены' : 'Заявок пока нет' }}
			</p>
			<article
				v-for="r in filtered"
				:key="r.id"
			>
				<div>
					<strong>{{ r.name }} · {{ r.phone }}</strong>
					<p>{{ r.form }} · {{ new Date(r.createdAt).toLocaleString('ru-RU') }}</p>
					<p v-if="r.source">
						{{ r.source }}
					</p>
					<p>Почта · {{ deliveries[r.mailDelivery] }}</p>
					<p>MacroCRM · {{ deliveries[r.delivery] }} {{ r.httpStatus ?? '' }} {{ r.remoteId ?? '' }}</p>
					<p
						v-for="(value, key) in r.details"
						:key="key"
					>
						{{ key }} · {{ value }}
					</p>
				</div>
				<select
					v-model="r.status"
					:disabled="!grants.includes('leads.write')"
					aria-label="Статус"
				>
					<option value="new">
						Новая
					</option>
					<option value="work">
						В работе
					</option>
					<option value="done">
						Закрыта
					</option>
				</select>
				<input
					v-model="r.note"
					placeholder="Комментарий"
					:disabled="!grants.includes('leads.write')"
				>
				<button
					v-if="grants.includes('leads.write')"
					:disabled="busy"
					@click="save(r, 'write')"
				>
					Сохранить
				</button>
				<button
					v-if="grants.includes('leads.delete')"
					:disabled="busy"
					@click="save(r, 'delete')"
				>
					Удалить
				</button>
			</article>
		</div>
	</section>
</template>

<style scoped>
.adm-simple > p:not(:empty) {
	padding: 36px 0 16px;
	text-align: center;
	color: var(--adm-muted);
}
article > div {
	flex: 1 1 270px;
}
article p {
	color: var(--adm-muted);
	margin-top: 5px;
}
.row {
	margin-bottom: 18px;
}
</style>
