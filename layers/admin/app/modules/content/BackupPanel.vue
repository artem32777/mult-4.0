<script setup lang="ts">
import { ref } from 'vue'
import AdminIcon from './AdminIcon.vue'

const list = () => $fetch('/api/admin/backups')
const state = ref(await list())
const busy = ref(false)
const message = ref('')
async function refresh(create = false) {
	busy.value = true
	message.value = ''
	try {
		if (create) {
			await $fetch('/api/admin/backups', { method: 'POST' })
			message.value = 'Копия создана. Архив прошёл проверку чтения.'
		}
		state.value = await list()
	} catch (error) {
		const code = (error as { statusCode?: number }).statusCode
		message.value = code === 409
			? 'Копирование уже идёт.'
			: code === 429
				? 'Подождите минуту между копиями.'
				: 'Не удалось выполнить операцию. Проверьте доступ к PostgreSQL, утилитам и каталогу копий.'
	} finally {
		busy.value = false
	}
}
</script>

<template>
	<section>
		<div class="adm-heading">
			<h1>Резервные копии</h1>
			<span class="adm-count">{{ state.archives.length }}</span>
			<button
				:disabled="busy"
				@click="refresh()"
			>
				Обновить
			</button>
			<button
				class="primary"
				:disabled="busy"
				@click="refresh(true)"
			>
				<AdminIcon name="plus" />{{ busy ? 'Подождите…' : 'Создать копию' }}
			</button>
		</div>
		<div class="adm-panel">
			<div class="info">
				<strong>База PostgreSQL</strong>
				<p>В архив входят данные сайта, медиабиблиотека и учётные записи. Файлы из public хранятся отдельно.</p>
				<p>{{ state.hour === null ? 'Автоматическое копирование выключено' : 'Ежедневно с ' + state.hour + ':00 UTC' }}</p>
				<p
					v-if="message"
					role="status"
				>
					{{ message }}
				</p>
			</div>
			<div
				v-for="archive in state.archives"
				:key="archive.name"
				class="archive"
			>
				<AdminIcon name="backups" /><strong>{{ archive.name }}</strong>
				<time>{{ new Date(archive.createdAt).toLocaleString('ru-RU') }}</time>
				<span>{{ (archive.size / 1048576).toFixed(1) }} МБ</span>
			</div>
			<div
				v-if="!state.archives.length"
				class="archive"
			>
				Пока нет резервных копий
			</div>
		</div>
	</section>
</template>

<style scoped>
.info, .archive { padding: 22px; }
.info p { margin: 10px 0 0; color: var(--adm-muted); }
.archive { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; border-top: 1px solid var(--adm-border); }
.archive strong { margin-right: auto; overflow-wrap: anywhere; }
</style>
