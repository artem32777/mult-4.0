<script setup lang="ts">
import { ref } from 'vue'

const load = () => $fetch('/api/admin/imports')
const history = ref(await load())
async function refresh() {
	history.value = await load()
}
</script>

<template>
	<div class="adm-panel history">
		<header>
			<strong>История импорта</strong>
			<button
				type="button"
				@click="refresh"
			>
				Обновить
			</button>
		</header>
		<p>{{ history.minutes ? 'Автоматическая загрузка CSV каждые ' + history.minutes + ' мин.' : 'Автоматическая загрузка отключена' }}</p>
		<p v-if="!history.rows.length">
			Здесь появятся результаты загрузки файлов.
		</p>
		<div
			v-for="row in history.rows"
			:key="row.id"
			class="run"
		>
			<time>{{ new Date(row.createdAt).toLocaleString('ru-RU') }}</time>
			<span>{{ row.author ?? (row.actor === 'scheduler' ? 'Планировщик' : 'Удалённый пользователь') }} · {{ row.source.toUpperCase() }}</span>
			<span
				v-if="row.error"
				role="alert"
			>{{ row.error }}</span>
			<span v-else>Добавлено {{ row.created }} · Обновлено {{ row.updated }}</span>
		</div>
	</div>
</template>

<style scoped>
.history { padding: 18px; max-height: 410px; overflow: auto; margin-bottom: 20px; }
header,.run { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
p { margin: 10px 0; color: var(--adm-muted); }
.run { padding: 14px 0; border-top: 1px solid var(--adm-border); }
[role=alert] { color: var(--adm-danger, #bd3845); }
</style>
