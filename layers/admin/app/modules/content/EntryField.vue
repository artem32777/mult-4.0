<script setup lang="ts">
import { computed, ref } from 'vue'
import { copy, names, statuses } from './fields'
import AdminIcon from './AdminIcon.vue'
import MediaLibrary from './MediaLibrary.vue'

const model = defineModel<unknown>({ required: true })
const props = defineProps<{
	field: string
	options?: Record<string, { value: string | number | null, label: string }[]>
	grants: string[]
	templates?: Record<string, unknown>[]
	document?: boolean
	locked?: boolean
	block?: boolean
	depth?: number
}>()
const array = computed(() => (Array.isArray(model.value) ? (model.value as unknown[]) : null))
const record = computed(() =>
	model.value && typeof model.value === 'object' ? (model.value as Record<string, unknown>) : null,
)
const picker = ref(false)
const template = ref('TextSection')
const name = computed(() => props.options && props.field === 'slug' ? 'Адресный идентификатор' : names[props.field] ?? props.field)
const image = computed(() =>
	['image', 'logo', 'logoSrc', 'photos', 'images', 'src', 'poster', 'views', 'typicalImage'].includes(props.field),
)
const uploading = ref(false)
const error = ref('')
const samples: Record<string, unknown> = {
	children: { label: '', href: '/', device: 'all', marked: false, newTab: false, children: [] },
	videos: '',
	fields: { key: '', title: '', type: 'text', required: false },
	pointers: { title: '', x: 100, y: 100, size: 40, planoplan: '' },
	masks: { title: '', target: '', unit: false, path: '' },
	schedule: { day: '', time: '' },
	points: { x: 50, y: 50, title: '' },
	features: '',
	photos: '',
	images: '',
}
function add() {
	const list = array.value!
	if (props.field === 'children') {
		const item = copy(samples.children) as Record<string, unknown>
		if (props.depth === 1) delete item.children
		list.push(item)
	} else if (props.field === 'sections') {
		const block = props.templates?.find((t) => t.name === template.value)
		if (block) list.push({ ...copy(block), id: 'block-' + crypto.randomUUID().slice(0, 8) })
	} else list.push(copy(samples[props.field] ?? list.at(-1) ?? ''))
}
function move(i: number, direction: number) {
	const list = array.value!
	list.splice(i + direction, 0, list.splice(i, 1)[0])
}
const blocks: Record<string, string> = {
	Header: 'Шапка сайта',
	Footer: 'Подвал сайта',
	Hero: 'Первый экран',
	ApartmentSearch: 'Поиск квартир',
	ProjectOverview: 'О проекте',
	ProjectIntro: 'Преимущества проекта',
	ProjectGallery: 'Галерея',
	ProjectVideo: 'Видео',
	Benefits: 'Особенности',
	BuildingView: 'Визуальный выбор',
	ApartmentCollections: 'Подборки квартир',
	Finishes: 'Отделка',
	Construction: 'Ход строительства',
	VirtualTour: 'Виртуальный тур',
	NewsPreview: 'Лента новостей',
	Location: 'Расположение',
	Purchase: 'Как купить',
	Documents: 'Документы',
	Offices: 'Офисы',
	HomeLayouts: 'Планировки',
	Catalog: 'Каталог',
	News: 'Новости',
	Progress: 'Фотоотчёты',
	TextSection: 'Текст',
}
function caption(item: unknown, i: number) {
	if (item && typeof item === 'object') {
		const row = item as Record<string, unknown>
		if (props.field === 'sections') return (blocks[String(row.name)] ?? String(row.name)) + ' · ' + String(row.id)
		return String(row.title ?? row.label ?? row.name ?? row.day ?? name.value) + ' · ' + (i + 1)
	}
	return name.value + ' · ' + (i + 1)
}
async function upload(e: Event) {
	const input = e.target as HTMLInputElement
	const item = input.files?.[0]
	if (!item) return
	input.value = ''
	const body = new FormData()
	body.append('file', item)
	uploading.value = true
	error.value = ''
	try {
		model.value = (await $fetch('/api/admin/documents', { method: 'POST', body })).href
	} catch {
		error.value = 'Проверьте PDF, размер до 20 МБ'
	} finally {
		uploading.value = false
	}
}
function selectImage(id: string) {
	model.value = '/api/media/' + id
	picker.value = false
}
</script>

<template>
	<div
		v-if="array && field === 'features' && options?.features?.length"
		class="fields"
	>
		<strong>{{ name }}</strong>
		<label
			v-for="feature in new Set([...options.features.map(f => String(f.value)), ...array.map(String)])"
			:key="feature"
		>
			<input
				v-model="model"
				type="checkbox"
				:value="feature"
			> {{ feature }}
		</label>
	</div>
	<div
		v-else-if="array"
		class="fields"
	>
		<strong>{{ name }}</strong>
		<div
			v-for="(item, i) in array"
			:key="i"
			:class="{ nested: true, collapsible: item && typeof item === 'object' }"
		>
			<div class="row">
				<button
					type="button"
					:disabled="!i"
					title="Выше"
					aria-label="Выше"
					@click="move(i, -1)"
				>
					<AdminIcon
						name="arrow-up"
						:size="16"
					/>
				</button>
				<button
					type="button"
					:disabled="i === array.length - 1"
					title="Ниже"
					aria-label="Ниже"
					@click="move(i, 1)"
				>
					<AdminIcon
						name="arrow-down"
						:size="16"
					/>
				</button>
				<button
					v-if="array.length > 1 || field in samples || field === 'sections'"
					type="button"
					aria-label="Убрать"
					title="Убрать"
					class="danger"
					@click="array.splice(i, 1)"
				>
					<AdminIcon
						name="trash"
						:size="16"
					/>
				</button>
			</div>
			<details v-if="typeof item === 'object' && item">
				<summary>{{ caption(item, i) }}</summary>
				<EntryField
					v-model="array[i]"
					:field="field"
					:block="field === 'sections'"
					:depth="(depth ?? 0) + 1"
					:grants="grants"
				/>
			</details>
			<EntryField
				v-else
				v-model="array[i]"
				:field="field"
				:grants="grants"
			/>
		</div>
		<div class="row">
			<select
				v-if="field === 'sections'"
				v-model="template"
				aria-label="Тип блока"
			>
				<option
					v-for="t in templates"
					:key="String(t.name)"
					:value="t.name"
				>
					{{ blocks[String(t.name)] ?? t.name }}
				</option>
			</select>
			<button
				v-if="field === 'sections' || field in samples || array.length"
				type="button"
				@click="add"
			>
				Добавить · {{ name }}
			</button>
		</div>
	</div>
	<div
		v-else-if="record"
		class="fields"
	>
		<template
			v-for="key in Object.keys(record)"
			:key="key"
		>
			<EntryField
				v-if="!(block && key === 'name') && !(key === 'group' && record.categoryId) && !(record.progressGroupId && key === 'building') && !(record.finishGroupId && key === 'name') && !(record.lenderId && ['name', 'logo'].includes(key))"
				v-model="record[key]"
				:field="key"
				:options="options"
				:depth="depth"
				:grants="grants"
				:templates="templates"
				:document="document"
				:locked="locked && key === 'id'"
			/>
		</template>
	</div>
	<div
		v-else
		class="field"
	>
		<label>
			{{ name }}
			<select
				v-if="options?.[field]?.length"
				v-model="model"
			>
				<option
					v-for="opt in options[field]"
					:key="String(opt.value)"
					:value="opt.value"
				>{{ opt.label }}</option>
			</select>
			<input
				v-else-if="field === 'eventDate' || field === 'publishDate' || (document && field === 'date')"
				v-model="model"
				type="date"
				required
			>
			<input
				v-else-if="typeof model === 'boolean'"
				v-model="model"
				type="checkbox"
			>
			<input
				v-else-if="typeof model === 'number'"
				v-model.number="model"
				type="number"
				step="any"
				:disabled="locked"
			>
			<select
				v-else-if="field === 'device'"
				v-model="model"
			>
				<option value="all">Все устройства</option>
				<option value="desktop">Компьютер</option>
				<option value="mobile">Телефон и планшет</option>
			</select>
			<select
				v-else-if="field === 'type' && ['text', 'phone', 'email', 'textarea'].includes(String(model))"
				v-model="model"
			>
				<option value="text">Строка</option>
				<option value="phone">Телефон</option>
				<option value="email">Почта</option>
				<option value="textarea">Текст</option>
			</select>
			<select
				v-else-if="field === 'type' && ['flat', 'parking', 'commercial', 'storage'].includes(String(model))"
				v-model="model"
			>
				<option value="flat">Квартира</option>
				<option value="parking">Паркинг</option>
				<option value="storage">Кладовая</option>
				<option value="commercial">Коммерция</option>
			</select>
			<select
				v-else-if="field === 'status'"
				v-model="model"
			>
				<option
					v-for="(text, key) in statuses"
					:key="key"
					:value="key"
				>{{ text }}</option>
			</select>
			<textarea
				v-else-if="typeof model === 'string' && ['text', 'about', 'description', 'disclaimer'].includes(field)"
				v-model="model"
				rows="4"
			/>
			<input
				v-else
				v-model="model"
				:type="field === 'color' ? 'color' : field === 'date' ? 'date' : 'text'"
				:disabled="locked"
			>
		</label>
		<template v-if="image && grants.includes('media.read')">
			<img
				v-if="typeof model === 'string' && model.startsWith('/')"
				:src="model"
				alt=""
			>
			<button
				type="button"
				@click="picker = !picker"
			>
				{{ picker ? 'Закрыть' : 'Выбрать изображение' }}
			</button>
			<MediaLibrary
				v-if="picker"
				picker
				:grants="grants"
				@select="selectImage"
			/>
		</template>
		<template v-if="document && field === 'href'">
			<input
				type="file"
				accept="application/pdf"
				aria-label="Загрузить PDF"
				@change="upload"
			>
			<span>{{ uploading ? 'Загрузка…' : error }}</span>
		</template>
	</div>
</template>

<style scoped>
.fields,
.field,
label {
	display: grid;
	gap: 8px;
	min-width: 0;
}
.fields {
	gap: 14px;
	width: 100%;
}
.nested {
	position: relative;
	padding: 14px;
	border: 1px solid var(--adm-border);
	border-radius: 8px;
	min-width: 0;
	background: var(--adm-panel);
}
.nested > .row {
	gap: 4px;
	margin-bottom: 10px;
}
.nested > .row button {
	padding: 6px;
	min-height: 31px;
}
.collapsible > .row {
	position: absolute;
	right: 10px;
	top: 10px;
	margin: 0;
}
summary {
	cursor: pointer;
	padding: 2px 108px 2px 0;
	color: var(--adm-ink);
	font-weight: 600;
	min-height: 23px;
	overflow-wrap: anywhere;
	display: list-item;
}
details[open] > summary {
	margin-bottom: 18px;
}
details[open] > .fields {
	border-top: 1px solid var(--adm-border);
	padding-top: 16px;
}
textarea,
select,
input {
	font: inherit;
	color: inherit;
	min-width: 0;
}
select {
	appearance: auto;
}
@media (max-width: 600px) {
	.nested {
		padding: 10px 6px;
	}
	.collapsible > .row {
		position: static;
		margin-bottom: 8px;
	}
	summary {
		padding: 0;
	}
}
img {
	width: 120px;
	height: 76px;
	object-fit: contain;
}
button {
	justify-self: start;
}
</style>
