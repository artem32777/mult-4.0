<script setup lang="ts">
import { titles } from '#shared/site'

const changes = await $fetch('/api/admin/changes')
const resources: Record<string, string> = {
	...titles,
	news: 'Новости и акции',
	notifications: 'Уведомления',
	backups: 'Резервные копии',
	users: 'Пользователи',
	roles: 'Роли',
	flats: 'Помещения',
	complexes: 'Жилые комплексы', estateSections: 'Секции', floors: 'Этажи', completions: 'Сроки сдачи',
	feedSettings: 'Выгрузки XML', unitGroups: 'Группы типов', unitTypes: 'Типы помещений', unitStatuses: 'Статусы', unitFeatures: 'Особенности',
	buildings: 'Корпуса',
	leads: 'Заявки',
	import: 'Недвижимость',
}
const actions: Record<string, string> = {
	backup: 'Создание копии',
	save: 'Сохранение',
	delete: 'Удаление',
	write: 'Изменение',
	import: 'Импорт',
	ban: 'Блокировка',
	unban: 'Разблокировка',
	profile: 'Изменение профиля',
	revoke: 'Завершение сеансов',
}
</script>

<template>
	<section>
		<div class="adm-heading">
			<h1>Журнал изменений</h1>
			<span class="adm-count">{{ changes.length }}</span>
		</div>
		<div class="adm-panel">
			<p v-if="!changes.length">
				Пока нет записей
			</p>
			<template v-else>
				<div class="log-row">
					<span>Дата и время</span><span>Сотрудник</span><span>Раздел</span><span>Действие</span>
				</div>
				<div
					v-for="c in changes"
					:key="c.id"
					class="log-row"
				>
					<time>{{ new Date(c.createdAt).toLocaleString('ru-RU') }}</time>
					<strong>{{ c.actor || (c.resource === 'backups' ? 'Планировщик' : 'Удалённый пользователь') }}</strong>
					<span>{{ resources[c.resource] ?? c.resource }} · {{ c.record }}</span>
					<span>{{ actions[c.action] ?? c.action }}</span>
				</div>
			</template>
		</div>
	</section>
</template>

<style scoped>
.adm-panel {
	overflow: hidden;
}
p {
	padding: 42px;
	text-align: center;
	color: var(--adm-muted);
}
.log-row {
	display: grid;
	grid-template-columns: 1fr 1fr 1.5fr 1fr;
	gap: 12px;
	padding: 17px 20px;
	overflow-wrap: anywhere;
	border-top: 1px solid var(--adm-border);
}
.log-row:first-child {
	background: var(--adm-hover);
	color: var(--adm-muted);
	font-weight: 600;
	border: 0;
}
@media (max-width: 800px) {
	.log-row {
		grid-template-columns: 1fr 1fr;
		font-size: 13px;
	}
	.log-row:first-child {
		display: none;
	}
}
</style>
