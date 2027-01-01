<script setup lang="ts">
import AdminIcon from './AdminIcon.vue'
import { computed, ref, watch } from 'vue'
import MediaLibrary from './MediaLibrary.vue'

const props = defineProps<{ grants: string[] }>()
const can = (action: string) => props.grants.includes('news.' + action)
const load = () => $fetch('/api/admin/news')
const rows = ref(await load())
type Item = (typeof rows.value)[number]
const search = ref('')
const category = ref('')
const state = ref('')
const page = ref(1)
const size = 10
const sort = ref<'title' | 'publishAt'>('publishAt')
const ascending = ref(false)
const mobileSort = computed({
	get: () => sort.value + (ascending.value ? '-asc' : '-desc'),
	set: (key: string) => {
		sort.value = key.startsWith('title') ? 'title' : 'publishAt'
		ascending.value = key.endsWith('-asc')
	},
})
const menu = ref<number>()
const today = Date.now()
function status(item: Item) {
	return !item.published
		? 'Черновик'
		: Date.parse(item.publishAt) > today
			? 'Запланировано'
			: item.expireAt && Date.parse(item.expireAt) <= today
				? 'Снято'
				: 'Опубликовано'
}
const available = (item: Item) => !item.published || can('publish')
const editable = (item: Item) => available(item) && can('write')
const path = (item: Item) =>
	item.slug ? (item.category === 'Акции' ? '/akcii-' : '/novosti-') + item.slug : '/news/' + item.id
const filtered = computed(() =>
	rows.value
		.filter(
			(item) =>
				(!category.value || category.value === item.category)
				&& (!state.value || state.value === status(item))
				&& item.title.toLowerCase().includes(search.value.toLowerCase()),
		)
		.sort((a, b) => (ascending.value ? 1 : -1) * a[sort.value].localeCompare(b[sort.value], 'ru')),
)
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / size)))
const visible = computed(() => filtered.value.slice((page.value - 1) * size, page.value * size))
watch([search, category, state], () => {
	page.value = 1
})
watch(pages, (count) => {
	page.value = Math.min(page.value, count)
})
function order(key: typeof sort.value) {
	ascending.value = sort.value === key ? !ascending.value : key === 'title'
	sort.value = key
}
const busy = ref(false)
const picker = ref(false)
const message = ref('')
const editor = ref<ReturnType<typeof draft> | null>(null)

function draft(item?: Item) {
	const date = item ? new Date(item.publishAt) : new Date()
	const end = item?.expireAt ? new Date(item.expireAt) : null
	return {
		slug: item?.slug ?? '',
		expireAt: end ? new Date(end.getTime() - end.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '',
		current: item ? { id: item.id, version: item.version } : undefined,
		title: item?.title ?? '',
		category: item?.category ?? 'Новости',
		body: item?.body ?? '',
		imageId: item?.imageId ?? null,
		published: item?.published ?? false,
		publishAt: new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
	}
}

function open(item?: Item) {
	menu.value = undefined
	editor.value = draft(item)
	window.scrollTo(0, 0)
	picker.value = false
	message.value = ''
}

async function submit(remove?: Item) {
	menu.value = undefined
	if (busy.value) return
	if (remove && !window.confirm('Удалить материал «' + remove.title + '»?')) return
	busy.value = true
	message.value = ''
	try {
		const fields = editor.value
		const body = remove
			? { action: 'delete', id: remove.id, version: remove.version }
			: {
					action: 'save',
					...fields,
					slug: fields!.slug || null,
					expireAt: fields!.expireAt ? new Date(fields!.expireAt).toISOString() : null,
					publishAt: new Date(fields!.publishAt).toISOString(),
				}
		await $fetch('/api/admin/news', { method: 'POST', body })
		editor.value = null
		search.value = ''
		rows.value = await load()
		message.value = remove ? 'Материал удалён' : 'Материал сохранён'
	} catch (error) {
		message.value
			= (error as { statusCode?: number }).statusCode === 409
				? 'Адрес занят или материал уже изменён. Проверьте адрес и версию.'
				: 'Не удалось сохранить. Проверьте заполнение полей и права доступа.'
	} finally {
		busy.value = false
	}
}
</script>

<template>
	<section>
		<div class="adm-heading">
			<button
				v-if="editor"
				class="back"
				aria-label="К списку"
				@click="editor = null"
			>
				<AdminIcon name="arrow-left" />
			</button>
			<h1>{{ editor ? (editor.current ? 'Редактирование материала' : 'Новый материал') : 'Новости и акции' }}</h1>
			<span
				v-if="!editor"
				class="adm-count"
			>{{ rows.length }}</span>
			<button
				v-if="!editor && can('write')"
				class="primary"
				@click="open()"
			>
				<AdminIcon name="plus" />Добавить материал
			</button>
		</div>
		<p
			v-if="message"
			role="status"
		>
			{{ message }}
		</p>
		<form
			v-if="editor"
			class="editor adm-panel"
			@submit.prevent="submit()"
		>
			<label>Заголовок<input
				v-model.trim="editor.title"
				required
				maxlength="255"
			></label>
			<div class="row">
				<label>Категория<select v-model="editor.category">
					<option>Новости</option>
					<option>Акции</option>
				</select></label>
				<label>Дата и время (местные)<input
					v-model="editor.publishAt"
					type="datetime-local"
					required
				></label>
			</div>
			<div class="row">
				<label>Адрес после {{ editor.category === 'Акции' ? '/akcii-' : '/novosti-' }}
					<input
						v-model.trim="editor.slug"
						pattern="[A-Za-z0-9_\-]+"
						maxlength="200"
					>
				</label>
				<label>Снять с публикации
					<input
						v-model="editor.expireAt"
						type="datetime-local"
						:min="editor.publishAt"
					>
				</label>
			</div>
			<label>Текст<textarea
				v-model.trim="editor.body"
				rows="8"
				required
				maxlength="50000"
			/></label>
			<small>Пустая строка разделяет абзацы. Начните строку с «• » для пункта списка.</small>
			<div class="row">
				<img
					v-if="editor.imageId"
					:src="'/api/media/' + editor.imageId"
					alt="Обложка"
				>
				<button
					v-if="grants.includes('media.read')"
					type="button"
					@click="picker = !picker"
				>
					{{ picker ? 'Закрыть библиотеку' : 'Выбрать обложку' }}
				</button>
				<button
					v-if="editor.imageId"
					type="button"
					@click="editor.imageId = null"
				>
					Убрать обложку
				</button>
			</div>
			<MediaLibrary
				v-if="picker"
				:grants="grants"
				picker
				@select="
					editor.imageId = $event;
					picker = false;
				"
			/>
			<div class="row">
				<label
					v-if="can('publish')"
					class="row"
				><input
					v-model="editor.published"
					type="checkbox"
				> Публиковать с указанной даты</label>
				<button
					:disabled="busy"
					type="submit"
					class="primary"
				>
					{{ editor.published ? 'Сохранить публикацию' : 'Сохранить черновик' }}
				</button>
				<button
					type="button"
					:disabled="busy"
					@click="editor = null"
				>
					Отмена
				</button>
			</div>
		</form>
		<div
			v-else
			class="adm-panel publications"
			@keydown.esc="menu = undefined"
		>
			<div class="filters">
				<label><AdminIcon name="search" /><input
					v-model.trim="search"
					type="search"
					aria-label="Поиск по заголовку"
					placeholder="Поиск по заголовку"
				></label>
				<select
					v-model="category"
					aria-label="Категория"
				>
					<option value="">
						Все категории
					</option>
					<option>Новости</option>
					<option>Акции</option>
				</select>
				<select
					v-model="state"
					aria-label="Статус"
				>
					<option value="">
						Все статусы
					</option>
					<option
						v-for="name in ['Опубликовано', 'Черновик', 'Запланировано', 'Снято']"
						:key="name"
					>
						{{ name }}
					</option>
				</select>
				<select
					v-model="mobileSort"
					class="mobile-sort"
					aria-label="Сортировка"
				>
					<option value="publishAt-desc">
						Сначала новые
					</option>
					<option value="publishAt-asc">
						Сначала старые
					</option>
					<option value="title-asc">
						Заголовок от А до Я
					</option>
					<option value="title-desc">
						Заголовок от Я до А
					</option>
				</select>
			</div>
			<table>
				<thead>
					<tr>
						<th>
							<button @click="order('title')">
								Заголовок
								<AdminIcon
									v-if="sort === 'title'"
									:name="ascending ? 'arrow-up' : 'arrow-down'"
									:size="14"
								/>
							</button>
						</th>
						<th>Категория</th>
						<th>
							<button @click="order('publishAt')">
								Дата публикации
								<AdminIcon
									v-if="sort === 'publishAt'"
									:name="ascending ? 'arrow-up' : 'arrow-down'"
									:size="14"
								/>
							</button>
						</th>
						<th>Статус</th>
						<th aria-label="Действия" />
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="item in visible"
						:key="item.id"
					>
						<td>
							<div class="story">
								<img
									v-if="item.imageId"
									:src="'/api/media/' + item.imageId"
									alt=""
									loading="lazy"
								>
								<span
									v-else
									class="placeholder"
								><AdminIcon
									name="image"
									:size="21"
								/></span>
								<button
									v-if="editable(item)"
									class="title"
									@click="open(item)"
								>
									{{ item.title }}
								</button>
								<strong v-else>{{ item.title }}</strong>
							</div>
						</td>
						<td>{{ item.category }}</td>
						<td>
							{{ new Date(item.publishAt).toLocaleDateString('ru-RU') }}
							<small>{{
								new Date(item.publishAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
							}}</small>
						</td>
						<td>
							<span
								class="badge"
								:data-state="status(item)"
							>{{ status(item) }}</span>
						</td>
						<td class="actions">
							<button
								v-if="editable(item) || status(item) === 'Опубликовано' || (available(item) && can('delete'))"
								class="more"
								:aria-label="'Действия — ' + item.title"
								:aria-expanded="menu === item.id"
								@click="menu = menu === item.id ? undefined : item.id"
							>
								<AdminIcon
									name="more"
									:size="21"
								/>
							</button>
							<template v-if="menu === item.id">
								<button
									class="mask"
									aria-label="Закрыть"
									@click="menu = undefined"
								/>
								<div class="popover adm-panel">
									<button
										v-if="editable(item)"
										@click="open(item)"
									>
										<AdminIcon
											name="edit"
											:size="16"
										/>Изменить
									</button>
									<a
										v-if="status(item) === 'Опубликовано'"
										:href="path(item)"
										target="_blank"
										rel="noopener"
										@click="menu = undefined"
									><AdminIcon
										name="external"
										:size="16"
									/>Открыть на сайте</a>
									<button
										v-if="available(item) && can('delete')"
										class="danger"
										:disabled="busy"
										@click="submit(item)"
									>
										<AdminIcon
											name="trash"
											:size="16"
										/>Удалить
									</button>
								</div>
							</template>
						</td>
					</tr>
				</tbody>
			</table>
			<p
				v-if="!visible.length"
				class="no-data"
			>
				Нет материалов
			</p>
			<footer>
				<span>{{ filtered.length ? (page - 1) * size + 1 : 0 }}–{{ Math.min(page * size, filtered.length) }} из
					{{ filtered.length }}</span>
				<button
					aria-label="Назад"
					:disabled="page === 1"
					@click="page--"
				>
					<AdminIcon name="chevron-left" />
				</button>
				<button
					v-for="n in pages"
					:key="n"
					:aria-current="page === n ? 'page' : undefined"
					@click="page = n"
				>
					{{ n }}
				</button>
				<button
					aria-label="Далее"
					:disabled="page === pages"
					@click="page++"
				>
					<AdminIcon name="chevron-right" />
				</button>
			</footer>
		</div>
	</section>
</template>

<style scoped lang="scss" src="./news.scss"></style>
