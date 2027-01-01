<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { feedFormats, relations, parentFields, kinds, titles, type Kind, entrySchemas, directorySchemas, buildingSchema, flatSchema } from '#shared/site'
import ImportHistory from './ImportHistory.vue'
import AdminIcon from './AdminIcon.vue'
import { copy, defaults, statuses, names } from './fields'
import EntryField from './EntryField.vue'

const props = defineProps<{ resource: 'content' | 'pages' | 'estate', grants: string[] }>()
const estateKinds = ['buildings', 'flats', 'complexes', 'estateSections', 'floors', 'completions', 'unitGroups', 'unitTypes', 'unitStatuses', 'unitFeatures', 'feedSettings'] as const
const estateSchemas = { buildings: buildingSchema, flats: flatSchema, ...directorySchemas }
type EstateKind = typeof estateKinds[number]
type Collection = Kind | EstateKind
const isEstate = (key: Collection): key is EstateKind => Object.hasOwn(estateSchemas, key)
const fetchEstate = () => $fetch('/api/admin/estate')
const catalog = ref<Awaited<ReturnType<typeof fetchEstate>>>()
type Row = {
	id: string | number
	version: number
	active: boolean
	position: number
	data: Record<string, unknown>
}
const collections = computed(() =>
	props.resource === 'estate'
		? estateKinds
		: props.resource === 'pages'
			? (['pages'] as const)
			: kinds.filter((k) => k !== 'pages'),
)
const labels = { ...titles, feedSettings: 'Выгрузки XML', unitGroups: 'Группы типов', unitTypes: 'Типы помещений', unitStatuses: 'Статусы', unitFeatures: 'Особенности', complexes: 'Жилые комплексы', estateSections: 'Секции', floors: 'Этажи', completions: 'Сроки сдачи', buildings: 'Корпуса', flats: 'Квартиры' }
const kind = ref<Collection>(collections.value[0]!)
const rows = ref<Row[]>([])
const parents = ref<{ id: number, title: string, logo: string }[]>([])
const templates = ref<Record<string, unknown>[]>([])
const search = ref('')
const busy = ref(false)
const page = ref(1)
const size = ref(20)
const status = ref('')
const building = ref<number | ''>('')
const unit = ref('')
const loaded = ref(false)
const failed = ref(false)
const unitTypes: Record<string, string> = {
	flat: 'Квартиры',
	commercial: 'Коммерция',
	parking: 'Паркинги',
	storage: 'Кладовые',
}
const directories: { group: string, keys: Kind[] }[] = [
	{ group: 'Сайт', keys: ['settings', 'menu', 'forms', 'translations'] },
	{ group: 'Объекты', keys: ['flatBlocks', 'visual', 'finishGroups', 'finishes', 'lenders', 'banks'] },
	{ group: 'Строительство', keys: ['progressGroups', 'albums', 'cameras'] },
	{ group: 'Документы', keys: ['documentGroups', 'documentCategories', 'documents'] },
	{ group: 'Контакты', keys: ['offices', 'socials'] },
]
const historyOpen = ref(false)
const historyVersion = ref(0)
const importing = ref<HTMLInputElement>()
const msg = ref('')
const edit = ref<{
	id?: string | number
	version?: number
	position: number
	active: boolean
	data: Record<string, unknown>
} | null>(null)
const can = (action: string) => props.grants.includes(props.resource + '.' + action)
const filtered = computed(() =>
	rows.value.filter(
		(row) =>
			(!status.value || status.value === (kind.value === 'flats' ? row.data.status : String(row.active)))
			&& (!building.value || row.data.buildingId === building.value)
			&& (!unit.value || row.data.type === unit.value)
			&& (!search.value
				|| (row.id + ' ' + JSON.stringify(row.data)).toLowerCase().includes(search.value.toLowerCase())),
	),
)
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / size.value)))
const start = computed(() => (page.value - 1) * size.value)
watch([search, status, building, unit, size], () => {
	page.value = 1
})
watch(pages, (count) => {
	page.value = Math.min(count, page.value)
})
function clear() {
	search.value = ''
	status.value = ''
	building.value = ''
	unit.value = ''
	page.value = 1
}
async function load(value: Collection) {
	busy.value = true
	failed.value = false
	try {
		if (isEstate(value)) {
			const estate = await fetchEstate()
			catalog.value = estate
			rows.value = estate[value].map(({ version, ...data }) => ({
				id: data.id,
				version,
				active: 'active' in data ? data.active : data.status === 'available',
				position: 0,
				data,
			}))
		} else {
			const result = await $fetch('/api/admin/entries', { query: { kind: value } })
			parents.value = result.parents
			rows.value = result.rows.map(row => ({ ...row, data: { ...((value === 'menu' || value === 'visual' || relations[value]) ? defaults[value] : {}), ...row.data } }))
			templates.value = result.templates
		}
		kind.value = value
		clear()
		loaded.value = true
		edit.value = null
	} catch {
		failed.value = true
		msg.value = 'Не удалось загрузить список. Повторите попытку.'
	} finally {
		busy.value = false
	}
}
await load(kind.value)
function open(row?: Row) {
	failed.value = false
	msg.value = ''
	edit.value = row ? copy(row) : { position: rows.value.length, active: true, data: copy(defaults[kind.value]) }
	const c = catalog.value
	if (!row && c && isEstate(kind.value)) {
		const data = edit.value.data
		if (kind.value !== 'flats') data.id = rows.value.reduce((max, r) => Math.max(max, Number(r.id)), 0) + 1
		if ('buildingId' in data) data.buildingId = building.value || c.buildings[0]?.id || 1
		if (kind.value === 'unitTypes') data.typeGroupId = c.unitGroups[0]?.id ?? 1
		if (kind.value === 'buildings') data.complex = c.complexes[0]?.title ?? ''
		if (kind.value === 'flats') data.floor = c.floors.find(f => f.buildingId === data.buildingId)?.number ?? 1
	}
}
const choices = computed(() => {
	const c = catalog.value
	const data = edit.value?.data
	const relation = !isEstate(kind.value) && relations[kind.value]
	if (relation) {
		return { [relation.field]: [
			{ value: null, label: relation.titleField ? 'Ввести вручную' : 'Без группы' },
			...parents.value.map(p => ({ value: p.id, label: p.title })),
		] }
	}
	if (!c || !data) return
	const options: Record<string, { value: string | number | null, label: string }[]> = {
		typeGroupId: c.unitGroups.map(g => ({ value: g.id, label: g.title })),
		unitTypeId: [{ value: null, label: 'Без привязки' }, ...c.unitTypes.filter(t => c.unitGroups.some(g => g.id === t.typeGroupId && g.type === data.type)).map(t => ({ value: t.id, label: t.title }))],
		unitStatusId: [{ value: null, label: 'Без привязки' }, ...c.unitStatuses.filter(s => s.status === data.status).map(s => ({ value: s.id, label: s.title }))],
		features: c.unitFeatures.map(f => ({ value: f.title, label: f.title })),
		buildingId: c.buildings.map(b => ({ value: b.id, label: b.title + ' · ' + b.complex })),
		complex: c.complexes.map(b => ({ value: b.title, label: b.title })),
		completionId: [{ value: null, label: 'Не указан' }, ...c.completions.map(b => ({ value: b.id, label: b.title }))],
		floor: c.floors.filter(b => b.buildingId === data.buildingId).map(b => ({ value: b.number, label: b.title })),
		section: c.estateSections.filter(b => b.buildingId === data.buildingId).map(b => ({ value: b.title, label: b.title })),
	}
	if (options.section!.length) options.section!.unshift({ value: '', label: 'Без секции' })
	for (const [key, list] of Object.entries(options)) {
		const value = data[key]
		if (list.length && (typeof value === 'string' || typeof value === 'number') && !list.some(o => o.value === value))
			list.push({ value, label: String(value) + ' (вне справочника)' })
	}
	return options
})
watch(() => edit.value?.data.type, (type, previous) => {
	if (edit.value && kind.value === 'flats' && previous !== undefined && type !== previous) edit.value.data.unitTypeId = null
})
watch(() => edit.value?.data.status, (status, previous) => {
	if (edit.value && kind.value === 'flats' && previous !== undefined && status !== previous) edit.value.data.unitStatusId = null
})
watch(() => edit.value?.data.buildingId, (id, previous) => {
	if (!edit.value || previous === undefined || kind.value !== 'flats') return
	edit.value.data.section = ''
	edit.value.data.floor = catalog.value?.floors.find(f => f.buildingId === id)?.number ?? 1
})
function title(r: Row) {
	const data = r.data
	if (kind.value === 'flats') return String(data.title) + ' № ' + (data.number || r.id)
	if (kind.value === 'pages') return String((data.head as { title?: string })?.title || data.path)
	return String(data.title ?? data.name ?? data.label ?? data.phone ?? r.id)
}
function detail(r: Row) {
	const d = r.data
	switch (kind.value) {
		case 'unitTypes': return catalog.value?.unitGroups.find(g => g.id === d.typeGroupId)?.title
		case 'unitGroups': return unitTypes[String(d.type)]
		case 'unitStatuses': return statuses[String(d.status)]
		case 'unitFeatures': return d.externalId
		case 'feedSettings':
		case 'floors':
		case 'estateSections':
			return catalog.value?.buildings.find(b => b.id === d.buildingId)?.title
		case 'buildings':
			return catalog.value?.completions.find(c => c.id === d.completionId)?.title
		case 'flats':
			return 'Корпус ' + d.buildingId + ' · ' + d.floor + ' этаж · ' + d.area + ' м²'
		case 'pages':
			return d.path
		case 'documents':
		case 'documentCategories':
			return parents.value.find(p => p.id === (d.categoryId ?? d.groupId))?.title ?? d.group
		case 'forms':
			return '/forms/' + d.slug
		case 'visual':
			return 'Схема ' + d.selector + ' · Узел ' + d.node
		case 'translations':
			return d.locale + ' · ' + d.value
		case 'flatBlocks':
			return d.area + ' · ' + d.price
		case 'albums':
			return d.building + ' · ' + d.year
		default:
			return d.complex || d.href || d.address || d.program || d.group || d.copyright || d.url
	}
}
function thumbnail(row: Row) {
	const d = row.data
	return String(d.image || d.logo || (d.images as string[])?.[0] || (d.photos as string[])?.[0] || '')
}
function link(row: Row) {
	if (!row.active) return ''
	switch (kind.value) {
		case 'pages':
			return String(row.data.path)
		case 'forms':
			return '/forms/' + row.data.slug
		case 'visual':
			return '/visual?selector=' + encodeURIComponent(String(row.data.selector)) + '&node=' + encodeURIComponent(String(row.data.node))
		case 'flats':
			return '/search?unit=' + row.id + '&type=' + row.data.type
		case 'documents':
			return String(row.data.href)
		default:
			return ''
	}
}
function countFields(r: Row) {
	const data = r.data
	if (kind.value === 'unitTypes') return catalog.value?.flats.filter(f => f.unitTypeId === data.id).length
	if (kind.value === 'unitGroups') return catalog.value?.unitTypes.filter(t => t.typeGroupId === data.id).length
	if (kind.value === 'unitStatuses') return catalog.value?.flats.filter(f => f.unitStatusId === data.id).length
	if (kind.value === 'unitFeatures') return catalog.value?.flats.filter(f => f.features.includes(String(data.title))).length
	if (kind.value === 'feedSettings') return data.city
	if (kind.value === 'floors') return data.number
	if (kind.value === 'completions') return data.eventDate
	if (kind.value === 'complexes') return catalog.value?.buildings.filter(b => b.complex === data.title).length
	if (kind.value === 'estateSections') return catalog.value?.flats.filter(f => f.buildingId === data.buildingId && f.section === data.title).length
	const value = data.sections || data.fields || data.photos || data.masks
	return Array.isArray(value) ? value.length : r.position
}
const column = computed(
	() =>
		(
			({
				pages: 'Блоки',
				forms: 'Поля',
				albums: 'Фото',
				visual: 'Области',
				flats: 'Цена',
				buildings: 'Комплекс',
				feedSettings: 'Город',
				unitTypes: 'Помещения',
				unitStatuses: 'Помещения',
				unitGroups: 'Типы',
				unitFeatures: 'Помещения',
				complexes: 'Корпуса',
				floors: 'Номер',
				estateSections: 'Помещения',
				completions: 'Дата сдачи',
			}) as Record<string, string>
		)[kind.value] || 'Порядок',
)
async function save(row: NonNullable<typeof edit.value>, remove = false) {
	if (remove && !window.confirm('Удалить запись?')) return
	const type = kind.value
	const schema = isEstate(type) ? estateSchemas[type] : entrySchemas[type]
	if (!isEstate(type)) {
		const relation = relations[type]
		const parent = relation && parents.value.find(p => p.id === row.data[relation.field])
		if (parent) Object.assign(row.data, parentFields(type, parent))
	}
	const valid = schema.safeParse(row.data)
	if (!remove && !valid.success) {
		failed.value = true
		msg.value
			= 'Проверьте поля — '
				+ valid.error.issues
					.map((i) => i.path.map((k) => names[String(k)] ?? k).join(' → ') || 'диапазоны значений')
					.join(', ')
		return
	}
	busy.value = true
	try {
		if (props.resource === 'estate')
			await $fetch('/api/admin/estate', {
				method: 'POST',
				body: { kind: type, data: row.data, version: row.version, action: remove ? 'delete' : 'save' },
			})
		else
			await $fetch('/api/admin/entries', {
				method: 'POST',
				body: { ...row, kind: type, action: remove ? 'delete' : 'save' },
			})
		await load(type)
		if (!failed.value) msg.value = remove ? 'Запись удалена' : 'Сохранено'
	} catch (e) {
		failed.value = true
		msg.value
			= (e as { statusCode?: number }).statusCode === 409
				? 'Конфликт версии, дубликат или запись используется'
				: 'Проверьте заполнение полей, вложения и права'
	} finally {
		busy.value = false
	}
}
async function importFile(e: Event) {
	const input = e.target as HTMLInputElement
	const file = input.files?.[0]
	if (!file) return
	busy.value = true
	try {
		if (file.size > 16 * 1024 * 1024) throw new Error('Файл больше 16 МБ')
		const text = await file.text()
		const legacy = /\.(csv|xml)$/i.test(file.name)
		const parser = !legacy
			? null
			: /\.xml$/i.test(file.name)
				? (await import('./legacyXml')).legacyXml
				: (await import('./legacyCsv')).legacyCsv
		const data = parser ? parser(text, await $fetch('/api/admin/estate')) : JSON.parse(text)
		const prompt = legacy
			? 'Импортировать по внешнему ID? Количество помещений — '
			+ data.flats.length
			+ '. Новых секций — ' + data.estateSections.length + ', этажей — ' + data.floors.length
			+ '. Изменение срока сдачи у корпусов — ' + data.buildings.length + '. Внешние изображения будут пропущены.'
			: 'Добавить отсутствующие записи справочников и обновить корпуса и помещения по ID из файла?'
		if (!window.confirm(prompt)) return
		await $fetch('/api/admin/estate', { method: 'POST', body: { kind: 'import', source: legacy ? (/\.xml$/i.test(file.name) ? 'xml' : 'csv') : 'json', data } })
		await load(kind.value)
		if (!failed.value) msg.value = 'Импорт завершён'
	} catch (error) {
		failed.value = true
		msg.value
			= (error as { statusCode?: number }).statusCode === 409
				? 'Конфликт данных. Обновите список и проверьте дубликаты.'
				: error instanceof Error && /^(Запись |Файл |В файле )/.test(error.message)
					? error.message
					: 'Не удалось импортировать. Проверьте формат и связи с корпусами.'
	} finally {
		historyVersion.value++
		input.value = ''
		busy.value = false
	}
}
function switchList(key?: Collection) {
	edit.value = null
	msg.value = ''
	failed.value = false
	if (key) return load(key)
}
</script>

<template>
	<div class="rc-root">
		<div class="adm-heading">
			<h1>
				{{
					edit
						? edit.id
							? 'Редактирование'
							: 'Новая запись'
						: resource === 'estate'
							? 'Недвижимость'
							: labels[kind]
				}}
			</h1>
			<span
				v-if="!edit"
				class="adm-count"
			>{{ rows.length }}</span>
			<span
				v-else
				class="rc-quiet"
			>{{ labels[kind] }} {{ edit.id ? '№ ' + edit.id : '' }}</span>
			<template v-if="!edit">
				<div
					v-if="resource === 'estate'"
					class="rc-controls estate-tools"
				>
					<a
						href="/api/admin/estate"
						download="estate.json"
					><AdminIcon
						name="download"
						:size="16"
					/>Экспорт JSON</a>
					<button
						v-if="can('import')"
						:aria-expanded="historyOpen"
						@click="historyOpen = !historyOpen"
					>
						История
					</button>
					<template v-if="can('import') && can('write')">
						<button
							:disabled="busy"
							title="JSON, CSV или XML"
							@click="importing?.click()"
						>
							<AdminIcon
								name="upload"
								:size="16"
							/>Импорт
						</button>
						<input
							ref="importing"
							style="display: none"
							type="file"
							accept=".json,.csv,.xml"
							@change="importFile"
						>
					</template>
				</div>
				<button
					v-if="can('write') && kind !== 'settings' && loaded"
					class="primary"
					:disabled="busy"
					@click="open()"
				>
					<AdminIcon name="plus" />Добавить
				</button>
			</template>
		</div>
		<p
			v-if="msg"
			role="status"
			class="rc-notice"
			:class="{ error: failed }"
		>
			{{ msg }}
		</p>
		<ImportHistory
			v-if="resource === 'estate' && !edit && historyOpen"
			:key="historyVersion"
		/>
		<form
			v-if="edit"
			class="adm-panel record-editor"
			@submit.prevent="save(edit)"
		>
			<div
				v-if="resource !== 'estate' && kind !== 'settings'"
				class="publish"
			>
				<label>Порядок <input
					v-model.number="edit.position"
					type="number"
					min="0"
				></label>
				<label><input
					v-model="edit.active"
					type="checkbox"
				> Опубликовано</label>
			</div>
			<EntryField
				v-model="edit.data"
				field="data"
				:options="choices"
				:templates="templates"
				:grants="grants"
				:locked="!!edit.version"
				:document="kind === 'documents'"
			/>
			<div class="rc-controls editor-actions">
				<button
					class="primary"
					type="submit"
					:disabled="busy"
				>
					<AdminIcon name="check" />Сохранить
				</button>
				<button
					type="button"
					:disabled="busy"
					@click="switchList()"
				>
					Отмена
				</button>
				<span
					v-if="failed"
					role="alert"
				>{{ msg }}</span>
			</div>
		</form>
		<div
			v-else
			:class="{ directory: resource === 'content' }"
		>
			<nav
				v-if="resource === 'content'"
				class="adm-panel directory-nav"
				aria-label="Справочники"
			>
				<div
					v-for="group in directories"
					:key="group.group"
				>
					<h3>{{ group.group }}</h3>
					<button
						v-for="key in group.keys"
						:key="key"
						:disabled="busy"
						:aria-pressed="kind === key"
						@click="switchList(key)"
					>
						{{ labels[key] }}
					</button>
				</div>
			</nav>
			<select
				v-if="resource === 'content'"
				class="directory-select"
				:value="kind"
				aria-label="Справочник"
				:disabled="busy"
				@change="switchList(($event.target as HTMLSelectElement).value as Kind)"
			>
				<optgroup
					v-for="group in directories"
					:key="group.group"
					:label="group.group"
				>
					<option
						v-for="key in group.keys"
						:key="key"
						:value="key"
					>
						{{ labels[key] }}
					</option>
				</optgroup>
			</select>
			<div
				class="adm-panel record-list"
				:aria-busy="busy"
			>
				<nav
					v-if="resource === 'estate'"
					class="record-tabs"
					aria-label="Недвижимость"
				>
					<button
						v-for="key in collections"
						:key="key"
						:disabled="busy"
						:aria-pressed="kind === key"
						@click="switchList(key)"
					>
						{{ labels[key] }}
					</button>
				</nav>
				<div
					v-if="kind === 'feedSettings'"
					class="rc-filters"
				>
					<p>Для каждого корпуса добавьте одну запись. Заполните все ID нужной площадки и включите запись. Ссылки содержат только доступные помещения.</p>
					<a
						v-for="(label, name) in feedFormats"
						:key="name"
						:href="'/api/estate/feed?format=' + name"
						target="_blank"
						rel="noopener"
					>{{ label }} ↗</a>
				</div>
				<div class="rc-filters">
					<label class="rc-search">
						<AdminIcon name="search" />
						<input
							v-model.trim="search"
							type="search"
							aria-label="Поиск по записям"
							placeholder="Поиск по записям"
						>
					</label>
					<select
						v-if="['flats', 'floors', 'estateSections'].includes(kind)"
						v-model="building"
						aria-label="Фильтр по корпусу"
					>
						<option value="">
							Все корпуса
						</option>
						<option
							v-for="house in catalog?.buildings"
							:key="house.id"
							:value="house.id"
						>
							{{ house.title }} · {{ house.complex }}
						</option>
					</select>
					<select
						v-if="kind === 'flats'"
						v-model="unit"
						aria-label="Тип помещения"
					>
						<option value="">
							Все помещения
						</option>
						<option
							v-for="(label, key) in unitTypes"
							:key="key"
							:value="key"
						>
							{{ label }}
						</option>
					</select>
					<select
						v-if="kind !== 'settings'"
						v-model="status"
						aria-label="Статус"
					>
						<option value="">
							Все статусы
						</option>
						<option
							v-for="(label, key) in kind === 'flats' ? statuses : { true: 'Активно', false: 'Скрыто' }"
							:key="key"
							:value="key"
						>
							{{ label }}
						</option>
					</select>
				</div>
				<div class="rc-grid rc-head">
					<span>Название</span><span>{{ column }}</span><span>Статус</span><span />
				</div>
				<article
					v-for="row in filtered.slice(start, start + size)"
					:key="row.id"
					class="rc-grid"
				>
					<div class="rc-item">
						<img
							v-if="thumbnail(row)"
							:src="thumbnail(row)"
							alt=""
							loading="lazy"
							:class="{ plan: kind === 'flats' || kind === 'flatBlocks' || kind === 'banks' }"
						>
						<div>
							<button
								v-if="can('write')"
								class="edit-title"
								:disabled="busy"
								@click="open(row)"
							>
								{{ title(row) }}
							</button>
							<strong v-else>{{ title(row) }}</strong>
							<small
								v-if="detail(row)"
								class="description"
							>{{ detail(row) }}</small>
						</div>
					</div>
					<span
						class="record-fact"
						:class="{ 'rc-secondary': kind !== 'flats' }"
					>{{
						kind === 'flats'
							? Number(row.data.price).toLocaleString('ru-RU') + ' ₽'
							: kind === 'buildings'
								? row.data.complex
								: countFields(row)
					}}</span>
					<span
						class="rc-badge"
						:class="{ positive: row.active, pending: row.data.status === 'reserved' }"
					>{{
						kind === 'flats' ? statuses[String(row.data.status)] : row.active ? 'Активно' : 'Скрыто'
					}}</span>
					<div class="rc-actions">
						<a
							v-if="link(row)"
							class="rc-icon"
							:href="link(row)"
							target="_blank"
							rel="noopener"
							aria-label="Открыть на сайте"
							title="Открыть на сайте"
						><AdminIcon
							name="external"
							:size="16"
						/></a>
						<button
							v-if="can('write')"
							class="rc-icon"
							:disabled="busy"
							title="Изменить"
							aria-label="Изменить"
							@click="open(row)"
						>
							<AdminIcon
								name="edit"
								:size="16"
							/>
						</button>
						<button
							v-if="can('delete') && kind !== 'settings' && row.data.path !== '/'"
							class="rc-icon rc-remove"
							:disabled="busy"
							title="Удалить"
							aria-label="Удалить"
							@click="save(row, true)"
						>
							<AdminIcon
								name="trash"
								:size="16"
							/>
						</button>
					</div>
				</article>
				<div
					v-if="!filtered.length"
					class="rc-empty"
				>
					<AdminIcon
						name="search"
						:size="26"
					/>
					<strong>{{
						busy
							? 'Загрузка…'
							: !loaded
								? 'Не удалось получить данные'
								: rows.length
									? 'Ничего не найдено'
									: 'Записей пока нет'
					}}</strong>
					<button
						v-if="rows.length"
						@click="clear()"
					>
						Сбросить фильтры
					</button>
					<button
						v-else-if="!loaded"
						@click="load(kind)"
					>
						Повторить
					</button>
				</div>
				<div
					v-else
					class="rc-footer"
				>
					<span>{{ start + 1 }}–{{ Math.min(start + size, filtered.length) }} из {{ filtered.length }}</span>
					<template v-if="filtered.length > 20">
						<select
							v-model.number="size"
							aria-label="Записей на странице"
						>
							<option
								v-for="n in [20, 50, 100]"
								:key="n"
								:value="n"
							>
								По {{ n }}
							</option>
						</select>
						<button
							aria-label="Назад"
							class="rc-icon"
							:disabled="page === 1"
							@click="page--"
						>
							<AdminIcon name="chevron-left" />
						</button>
						<span>{{ page }} / {{ pages }}</span>
						<button
							aria-label="Далее"
							class="rc-icon"
							:disabled="page >= pages"
							@click="page++"
						>
							<AdminIcon name="chevron-right" />
						</button>
					</template>
				</div>
			</div>
		</div>
	</div>
</template>

<style lang="scss" src="./records.scss"></style>

<style scoped>
.directory {
	display: grid;
	grid-template-columns: 202px minmax(0, 1fr);
	align-items: start;
	gap: 18px;
}
.directory-nav {
	padding: 8px 10px 14px;
}
.directory-nav h3 {
	margin: 14px 10px 5px;
	color: var(--adm-muted);
	font-size: 11px;
	text-transform: uppercase;
	letter-spacing: 0.07em;
	font-weight: 600;
}
.directory-nav button,
.record-tabs button,
.edit-title {
	color: inherit;
	background: transparent;
	box-shadow: none;
	border: 0;
	text-align: left;
	justify-content: start;
	padding: 8px 10px;
}
.directory-nav button {
	width: 100%;
	font-size: 13px;
}
.directory-nav button:hover {
	background: var(--adm-hover);
}
.directory-nav button[aria-pressed='true'] {
	color: var(--adm-accent);
	background: color-mix(in srgb, var(--adm-accent) 10%, transparent);
	font-weight: 600;
}
.directory-select {
	display: none;
}
.record-tabs {
	display: flex;
	flex-wrap: wrap;
	gap: 0 20px;
	padding-inline: 20px;
	border-bottom: 1px solid var(--adm-border);
}
.record-tabs button {
	padding: 14px 0;
	border-radius: 0;
	border-bottom: 2px solid transparent;
	color: var(--adm-muted);
}
.record-tabs button[aria-pressed='true'] {
	color: var(--adm-accent);
	border-color: currentColor;
}
.record-list {
	--rc-columns: minmax(0, 1fr) minmax(76px, 0.35fr) 118px 101px;
	min-width: 0;
}
.directory .record-list {
	--rc-columns: minmax(0, 1fr) 65px 96px 101px;
}
.rc-item .plan {
	object-fit: contain;
	background: white;
}
.edit-title {
	display: block;
	min-height: 0;
	padding: 0;
	line-height: 1.45;
	font-weight: 600;
	white-space: normal;
	overflow-wrap: anywhere;
}
.edit-title:hover {
	color: var(--adm-accent);
}
.description {
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
}
.record-fact {
	font-size: 13px;
}
.estate-tools {
	margin-left: auto;
}
.estate-tools + .primary {
	margin-left: 0;
}
.estate-tools a {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	color: var(--adm-muted);
	padding: 8px;
}
.estate-tools a:hover {
	color: var(--adm-accent);
}
form.record-editor {
	display: grid;
	gap: 22px;
	padding: 22px;
	min-width: 0;
}
.publish,
.publish label {
	display: flex;
	align-items: center;
	gap: 10px;
}
.publish {
	gap: 24px;
	flex-wrap: wrap;
	border-bottom: 1px solid var(--adm-border);
	padding-bottom: 18px;
}
.publish input[type='number'] {
	width: 94px;
}
.editor-actions {
	position: sticky;
	bottom: 0;
	padding: 14px 0;
	background: var(--adm-panel);
	border-top: 1px solid var(--adm-border);
	z-index: 2;
}
.editor-actions span {
	color: var(--adm-muted);
}
@container (max-width: 930px) {
	.directory {
		display: grid;
		grid-template-columns: 100%;
		gap: 12px;
	}
	.directory-nav {
		display: none;
	}
	.directory-select {
		display: block;
		width: 100%;
	}
}
@container (max-width:740px) {
	.estate-tools {
		order: 4;
		margin: 0;
	}
	.rc-grid .record-fact {
		grid-column: 1/-1;
	}
	form.record-editor {
		padding: 16px;
	}
	.adm-heading .primary {
		margin-left: auto;
	}
}
</style>
