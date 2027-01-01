<script setup lang="ts">
import AdminIcon from './AdminIcon.vue'
import { computed, ref, watch } from 'vue'

const props = defineProps<{ grants: string[], picker?: boolean }>()
const emit = defineEmits<{ select: [id: string] }>()
const library = ref(await $fetch('/api/admin/media'))
const pending = ref(false)
const message = ref('')
const search = ref('')
const filtered = computed(() =>
	library.value.filter((item) => item.name.toLowerCase().includes(search.value.toLowerCase())),
)

const limit = ref(36)
watch(search, () => {
	limit.value = 36
})
async function upload(event: Event) {
	const input = event.target as HTMLInputElement
	const file = input.files?.[0]
	if (!file) return
	input.value = ''
	if (file.size > 8388608) {
		message.value = 'Размер файла превышает 8 МБ'
		return
	}
	const body = new FormData()
	body.append('image', file)
	pending.value = true
	message.value = ''
	try {
		const item = await $fetch('/api/admin/media', { method: 'POST', body })
		library.value = await $fetch('/api/admin/media')
		search.value = ''
		if (props.picker) emit('select', item.id)
	} catch {
		message.value = 'Не удалось загрузить файл. Выберите JPG, PNG или WebP до 8 МБ и 40 Мп.'
	} finally {
		pending.value = false
	}
}

async function remove(id: string) {
	if (!window.confirm('Удалить изображение из библиотеки?')) return
	pending.value = true
	message.value = ''
	try {
		await $fetch(`/api/admin/media/${id}`, { method: 'DELETE' })
		library.value = library.value.filter((file) => file.id !== id)
	} catch {
		message.value = 'Удаление недоступно. Проверьте права и использование изображения.'
	} finally {
		pending.value = false
	}
}
</script>

<template>
	<section class="media-browser">
		<div class="adm-heading">
			<h2>{{ picker ? 'Выбор обложки' : 'Медиабиблиотека' }}</h2>
			<span class="adm-count">{{ library.length }}</span>
			<label
				v-if="grants.includes('media.upload')"
				class="primary upload"
			><AdminIcon name="upload" />Загрузить изображение<input
				type="file"
				accept="image/jpeg,image/png,image/webp"
				:disabled="pending"
				@change="upload"
			></label>
		</div>
		<div class="adm-panel">
			<div class="row">
				<input
					v-model.trim="search"
					type="search"
					placeholder="Поиск по имени файла"
					aria-label="Поиск по имени файла"
				>
				<small>JPG, PNG или WebP до 8 МБ</small>
			</div>
			<p
				v-if="message || pending"
				role="status"
			>
				{{ pending ? 'Обработка…' : message }}
			</p>
			<p v-if="!filtered.length">
				Нет изображений
			</p>
			<div class="gallery">
				<figure
					v-for="file in filtered.slice(0, limit)"
					:key="file.id"
				>
					<button
						v-if="picker"
						type="button"
						class="pick"
						@click="emit('select', file.id)"
					>
						<img
							:src="'/api/media/' + file.id"
							:alt="file.name"
							loading="lazy"
						>
					</button>
					<a
						v-else
						:href="'/api/media/' + file.id"
						target="_blank"
						rel="noopener"
					>
						<img
							:src="'/api/media/' + file.id"
							:alt="file.name"
							loading="lazy"
						>
					</a>
					<figcaption>{{ file.name }}</figcaption>
					<small>{{ file.width }} × {{ file.height }} · {{ Math.ceil(file.size / 1024) }} КБ</small>
					<small v-if="file.used">В материалах · {{ file.used }}</small>
					<button
						v-else-if="!picker && grants.includes('media.delete')"
						:disabled="pending"
						@click="remove(file.id)"
					>
						Удалить
					</button>
				</figure>
			</div>
			<button
				v-if="filtered.length > limit"
				type="button"
				class="load-more"
				@click="limit += 36"
			>
				Показать ещё
			</button>
		</div>
	</section>
</template>

<style scoped>
.upload {
	position: relative;
	cursor: pointer;
	display: flex;
	align-items: center;
	gap: 8px;
	border-radius: 7px;
	overflow: hidden;
}
.upload input {
	position: absolute;
	inset: 0;
	opacity: 0;
	cursor: pointer;
	width: 100%;
}
.upload:focus-within {
	outline: 2px solid var(--adm-accent);
	outline-offset: 3px;
}
.adm-panel {
	padding: 20px;
}
.load-more {
	display: flex;
	margin: 20px auto 0;
}
.gallery {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(min(185px, 100%), 1fr));
	gap: 20px;
	margin-top: 20px;
}
figure {
	margin: 0;
	display: grid;
	align-content: start;
	gap: 6px;
	min-width: 0;
	border: 1px solid var(--adm-border);
	padding: 10px;
	border-radius: 9px;
}
figcaption {
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}
img {
	display: block;
	width: 100%;
	aspect-ratio: 3/2;
	background: #f6f7fa;
	object-fit: contain;
	border-radius: 6px;
}
button.pick {
	padding: 0;
	overflow: hidden;
}
small {
	color: var(--adm-muted);
}
</style>
