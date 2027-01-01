<script setup lang="ts">
import Splitter from '~/common/components/ui/Splitter/Splitter.vue'
import AdminIcon from '../../modules/content/AdminIcon.vue'
import AdminBrand from '../../modules/content/AdminBrand.vue'
import { computed, nextTick, ref, watch } from 'vue'
import { useLocalStorage, useMediaQuery, useScrollLock, useTimeoutFn } from '@vueuse/core'
import { definePageMeta, useHead } from '#imports'
import { navigateTo } from '~/common/utils/router'
import { useAuthStore } from '#layers/admin/app/modules/auth/stores/authStore'
import MediaLibrary from '#layers/admin/app/modules/content/MediaLibrary.vue'
import NewsEditor from '#layers/admin/app/modules/content/NewsEditor.vue'
import { permissions } from '#shared/admin'
import RecordsPanel from '#layers/admin/app/modules/content/RecordsPanel.vue'
import LeadsPanel from '#layers/admin/app/modules/content/LeadsPanel.vue'
import BackupPanel from '#layers/admin/app/modules/content/BackupPanel.vue'
import ChangesPanel from '#layers/admin/app/modules/content/ChangesPanel.vue'

definePageMeta({ layout: 'admin-default' })

const auth = useAuthStore()
const me = computed(() => auth.user)
const loadUsers = () => $fetch('/api/admin/users')
const loadRoles = () => $fetch('/api/admin/roles')
const users = ref(me.value?.canReadUsers ? await loadUsers() : [])
const roles = ref(me.value?.owner ? await loadRoles() : [])
const tabs = computed(() =>
	[
		{ id: 'news', label: 'Новости и акции', show: me.value?.canReadNews },
		{ id: 'media', label: 'Медиабиблиотека', show: me.value?.grants?.includes('media.read') },
		{ id: 'content', label: 'Справочники', show: me.value?.grants.includes('content.read') },
		{ id: 'pages', label: 'Страницы', show: me.value?.grants.includes('pages.read') },
		{ id: 'estate', label: 'Недвижимость', show: me.value?.grants.includes('estate.read') },
		{ id: 'leads', label: 'Заявки', show: me.value?.grants.includes('leads.read') },
		{ id: 'backups', label: 'Резервные копии', show: me.value?.owner },
		{ id: 'changes', label: 'Журнал', show: me.value?.owner },
		{ id: 'users', label: 'Пользователи', show: me.value?.canReadUsers },
		{ id: 'roles', label: 'Роли', show: me.value?.owner },
	].filter((item) => item.show),
)
const tab = ref(tabs.value.find((t) => t.id === location.hash.slice(1))?.id ?? tabs.value[0]?.id)
const addingUser = ref(false)
const drawer = ref(false)
const mobile = useMediaQuery('(max-width: 1020px)')
const sidebarWidth = useLocalStorage('admin-sidebar-width', 260)
const initialWidth = Math.min(400, Math.max(224, sidebarWidth.value || 260))
const collapsed = useLocalStorage('admin-sidebar-collapsed', false)
const preview = ref(false)
const keyboard = ref(false)
const compact = computed(() => !mobile.value && collapsed.value && !preview.value && !keyboard.value)
const toggleLabel = computed(() => collapsed.value ? 'Закрепить меню' : 'Свернуть меню')
const menuButton = ref<HTMLButtonElement>()
const toggleButton = ref<HTMLButtonElement>()
const closeButton = ref<HTMLButtonElement>()
const menuSearch = ref<HTMLInputElement>()
const query = ref('')
const scrollLocked = useScrollLock(document.documentElement)
const { start: showPreview, stop: cancelPreview } = useTimeoutFn(() => {
	preview.value = true
}, 180, { immediate: false })

function hidePreview() {
	cancelPreview()
	preview.value = false
}

function toggleMenu() {
	hidePreview()
	keyboard.value = false
	collapsed.value = !collapsed.value
}

function focusMenu(event: FocusEvent) {
	const target = event.target as HTMLElement
	if (target === menuSearch.value || target.matches(':focus-visible')) keyboard.value = true
}

function blurMenu(event: FocusEvent) {
	const menu = event.currentTarget as HTMLElement
	if (!menu.contains(event.relatedTarget as Node | null)) keyboard.value = false
}

function escapeMenu() {
	if (query.value) {
		query.value = ''
		menuSearch.value?.focus()
		return
	}
	drawer.value = false
	if (collapsed.value) toggleButton.value?.focus()
	keyboard.value = false
	hidePreview()
	menuSearch.value?.blur()
}

watch(mobile, () => {
	drawer.value = false
	keyboard.value = false
	hidePreview()
})
watch(compact, (value) => {
	if (value) query.value = ''
})
watch(drawer, async (open) => {
	scrollLocked.value = open
	if (!open) query.value = ''
	await nextTick()
	if (mobile.value) (open ? closeButton : menuButton).value?.focus()
})
const dark = ref(localStorage.getItem('admin-theme') === 'dark')
const matchingTabs = computed(() => {
	const term = query.value.trim().toLowerCase()
	return tabs.value.filter((item) => item.label.toLowerCase().includes(term))
})
const sections = computed(() =>
	[
		{ name: 'Контент', ids: ['news', 'pages', 'media', 'content'] },
		{ name: 'Продажи', ids: ['estate', 'leads'] },
		{ name: 'Система', ids: ['users', 'roles', 'changes', 'backups'] },
	]
		.map((section) => ({
			...section,
			items: section.ids.map((id) => matchingTabs.value.find((item) => item.id === id)).filter((item) => !!item),
		}))
		.filter((s) => s.items.length),
)
const current = computed(() => tabs.value.find((item) => item.id === tab.value))
useHead(() => ({ title: (current.value?.label ?? 'Управление') + ' · Берёзка' }))
function selectTab(id: string) {
	tab.value = id
	query.value = ''
	menuSearch.value?.blur()
	keyboard.value = false
	hidePreview()
	drawer.value = false
	message.value = ''
	history.replaceState(history.state, '', '#' + id)
	window.scrollTo(0, 0)
}
function theme() {
	dark.value = !dark.value
	localStorage.setItem('admin-theme', dark.value ? 'dark' : 'light')
}
const groups = [
	{ name: 'Пользователи', key: 'users', actions: permissions.users },
	{ name: 'Новости и акции', key: 'news', actions: permissions.news },
	{ name: 'Медиабиблиотека', key: 'media', actions: permissions.media },
	{ name: 'Справочники', key: 'content', actions: permissions.content },
	{ name: 'Страницы', key: 'pages', actions: permissions.pages },
	{ name: 'Недвижимость', key: 'estate', actions: permissions.estate },
	{ name: 'Заявки', key: 'leads', actions: permissions.leads },
] as const
const labels = {
	read: 'Просмотр',
	write: 'Создание и правка',
	publish: 'Публикация',
	delete: 'Удаление',
	upload: 'Загрузка',
	import: 'Импорт',
}
const busy = ref(false)
const message = ref('')
const draft = ref({ id: '', role: '', grants: [] as string[] })
const person = ref({ name: '', email: '', password: '', roles: [] as string[] })
const profile = ref({ id: '', name: '', password: '' })

function manage(id: string, action: string) {
	if (action !== 'profile' && !window.confirm('Изменить доступ сотрудника?')) return
	return save(async () => {
		await $fetch('/api/admin/users/' + id, {
			method: 'POST',
			body: { action, name: profile.value.name, password: profile.value.password || undefined },
		})
		profile.value = { id: '', name: '', password: '' }
		users.value = await loadUsers()
	})
}
function removeRole() {
	if (!window.confirm('Удалить роль «' + draft.value.role + '»?')) return
	return save(async () => {
		await $fetch('/api/admin/roles/' + draft.value.id, { method: 'DELETE' })
		editRole()
		roles.value = await loadRoles()
	})
}

async function logout() {
	await $fetch('/api/auth/sign-out', { method: 'POST' })
	auth.clearUser()
	await navigateTo('/auth/login')
}

async function save(action: () => Promise<void>) {
	if (busy.value) return
	busy.value = true
	message.value = ''
	try {
		await action()
		message.value = 'Изменения сохранены'
	} catch (error) {
		const status = (error as { statusCode?: number }).statusCode
		message.value
			= status === 409
				? 'Запись уже существует или роль назначена сотруднику'
				: 'Не удалось сохранить. Проверьте данные и права доступа.'
	} finally {
		busy.value = false
	}
}

function editRole(item?: (typeof roles.value)[number]) {
	draft.value = {
		id: item?.id ?? '',
		role: item?.role ?? '',
		grants: Object.entries(item?.permission ?? {}).flatMap(([key, actions]) =>
			actions.map((action) => key + '.' + action),
		),
	}
}

function saveRole() {
	return save(async () => {
		const { id, role, grants } = draft.value
		const permission = Object.fromEntries(
			groups.map(({ key, actions }) => [
				key,
				grants.includes(key + '.read') ? actions.filter((action) => grants.includes(key + '.' + action)) : [],
			]),
		)
		await $fetch('/api/admin/roles', {
			method: 'POST',
			body: {
				id: id || undefined,
				role,
				permission,
			},
		})
		editRole()
		roles.value = await loadRoles()
	})
}

function createUser() {
	return save(async () => {
		await $fetch('/api/admin/users', { method: 'POST', body: person.value })
		addingUser.value = false
		person.value = { name: '', email: '', password: '', roles: [] }
		users.value = await loadUsers()
	})
}

function assign(memberId: string, value: string, role: string) {
	const current = value.split(',').filter((name) => name !== 'member')
	const next = current.includes(role) ? current.filter((name) => name !== role) : [...current, role]
	return save(async () => {
		await $fetch('/api/admin/users', { method: 'POST', body: { memberId, roles: next } })
		users.value = await loadUsers()
	})
}
</script>

<template>
	<NuxtLayout>
		<Splitter
			v-if="me"
			label="Изменить ширину меню"
			:default-size="initialWidth"
			:min-size="224"
			:max-size="400"
			:fixed-size="mobile ? 0 : collapsed ? 72 : undefined"
			:style="{ '--rail': sidebarWidth + 'px' }"
			class="admin"
			:class="{ dark, drawer, collapsed: collapsed && !mobile, compact }"
			:data-theme="dark ? 'dark' : 'light'"
			@resize="sidebarWidth = $event"
		>
			<template #start>
				<div
					class="veil"
					aria-hidden="true"
					@click="drawer = false"
				/>
				<aside
					id="admin-menu"
					class="adm-side"
					:inert="mobile && !drawer"
					aria-label="Меню управления"
					@pointerenter="collapsed && !mobile && $event.pointerType === 'mouse' && showPreview()"
					@pointerleave="hidePreview"
					@focusin="focusMenu"
					@focusout="blurMenu"
					@keydown.esc="escapeMenu"
				>
					<div class="adm-logo">
						<button
							v-if="!mobile"
							ref="toggleButton"
							:aria-label="toggleLabel"
							:title="toggleLabel"
							@click="toggleMenu"
						>
							<AdminIcon
								:name="collapsed ? 'expand' : 'collapse'"
								:size="21"
							/>
						</button>
						<AdminBrand />
						<button
							v-if="mobile"
							ref="closeButton"
							aria-label="Скрыть меню"
							@click="drawer = false"
						>
							<AdminIcon name="x" />
						</button>
					</div>
					<label
						v-if="tabs.length"
						class="adm-search"
					>
						<AdminIcon name="search" />
						<input
							ref="menuSearch"
							v-model="query"
							type="search"
							aria-label="Поиск по разделам"
							placeholder="Поиск по разделам"
							@keydown.enter.prevent="sections[0]?.items[0] && selectTab(sections[0].items[0].id)"
						>
					</label>
					<nav aria-label="Разделы управления">
						<div
							v-if="query && !sections.length"
							class="adm-empty"
							role="status"
						>
							Разделы не найдены
						</div>
						<div
							v-for="group in sections"
							:key="group.name"
						>
							<p>{{ group.name }}</p>
							<button
								v-for="item in group.items"
								:key="item.id"
								:aria-pressed="item.id === tab"
								@click="selectTab(item.id)"
							>
								<AdminIcon
									:name="item.id === 'media' ? 'image' : item.id"
									:size="19"
								/><span>{{ item.label }}</span>
							</button>
						</div>
					</nav>
					<div class="adm-account">
						<span>{{ me.name[0]?.toUpperCase() }}</span>
						<div>
							<strong>{{ me.name }}</strong><small>{{ me.owner ? 'Владелец' : me.roles.join(', ') }}</small>
						</div>
						<button
							aria-label="Выйти"
							title="Выйти"
							@click="logout"
						>
							<AdminIcon name="logout" />
						</button>
					</div>
				</aside>
			</template>
			<div
				class="adm-body"
				:inert="drawer"
			>
				<header class="adm-top">
					<button
						v-if="mobile"
						ref="menuButton"
						aria-controls="admin-menu"
						:aria-expanded="drawer"
						aria-label="Открыть меню"
						@click="drawer = true"
					>
						<AdminIcon
							name="menu"
							:size="21"
						/>
					</button>
					<span class="adm-breadcrumb"><AdminIcon
						name="home"
						:size="16"
					/> Управление сайтом <AdminIcon
						name="chevron-right"
						:size="14"
					/></span>
					<strong>{{ current?.label }}</strong>
					<a
						href="/"
						target="_blank"
						rel="noopener"
					>На сайт <AdminIcon
						name="external"
						:size="16"
					/></a>
					<button
						:aria-label="dark ? 'Светлая тема' : 'Тёмная тема'"
						@click="theme"
					>
						<AdminIcon
							:name="dark ? 'sun' : 'moon'"
							:size="19"
						/>
					</button>
				</header>
				<main class="adm-workspace">
					<Suspense :key="tab">
						<RecordsPanel
							v-if="tab === 'content' || tab === 'pages' || tab === 'estate'"
							:resource="tab"
							:grants="me.grants"
						/>
						<LeadsPanel
							v-else-if="tab === 'leads'"
							:owner="me.owner"
							:grants="me.grants"
						/>
						<BackupPanel v-else-if="tab === 'backups'" />
						<ChangesPanel v-else-if="tab === 'changes'" />
						<MediaLibrary
							v-else-if="tab === 'media'"
							:grants="me.grants"
						/>
						<NewsEditor
							v-else-if="me.canReadNews && tab === 'news'"
							:grants="me.grants"
						/><span v-else />
						<template #fallback>
							<p>Загрузка…</p>
						</template>
					</Suspense>

					<p
						v-if="message"
						role="status"
					>
						{{ message }}
					</p>
					<section v-if="me.owner && tab === 'roles'">
						<div class="adm-heading">
							<h1>Роли и права</h1>
							<span class="adm-count">{{ roles.length }}</span>
						</div>
						<div class="adm-simple roles">
							<div
								v-if="roles.length"
								class="row"
							>
								<button
									v-for="r in roles"
									:key="r.id"
									:aria-pressed="draft.id === r.id"
									@click="editRole(r)"
								>
									{{ r.role }}
								</button>
								<button
									v-if="draft.id"
									@click="editRole()"
								>
									Новая роль
								</button>
							</div>
							<form @submit.prevent="saveRole">
								<label>Название роли<input
									v-model.trim="draft.role"
									aria-label="Название роли"
									placeholder="Название роли"
									:disabled="!!draft.id"
									required
									maxlength="50"
								></label>
								<div
									v-for="group in groups"
									:key="group.key"
									class="row permissions"
								>
									<strong>{{ group.name }}</strong>
									<label
										v-for="action in group.actions"
										:key="action"
									>
										<input
											v-model="draft.grants"
											type="checkbox"
											:value="group.key + '.' + action"
											:disabled="action !== 'read' && !draft.grants.includes(group.key + '.read')"
										>
										{{ labels[action] }}
									</label>
								</div>
								<button :disabled="busy">
									{{ draft.id ? 'Сохранить права' : 'Создать роль' }}
								</button>
								<button
									v-if="draft.id"
									type="button"
									:disabled="busy"
									@click="removeRole"
								>
									Удалить роль
								</button>
							</form>
						</div>
					</section>
					<section v-if="me.canReadUsers && tab === 'users'">
						<div class="adm-heading">
							<h1>Пользователи</h1>
							<span class="adm-count">{{ users.length }}</span>
							<button
								v-if="me.owner"
								class="primary"
								@click="addingUser = !addingUser"
							>
								<AdminIcon :name="addingUser ? 'x' : 'plus'" />{{
									addingUser ? 'Отмена' : 'Добавить пользователя'
								}}
							</button>
						</div>
						<div class="adm-simple user-list">
							<article
								v-for="item in users"
								:key="item.id"
							>
								<div class="person">
									<span>{{ item.user.name[0]?.toUpperCase() }}</span>
									<div>
										<strong>{{ item.user.name }}</strong><small>{{ item.user.email }}</small>
									</div>
								</div>
								<span
									v-if="item.user.banned"
									class="danger"
								>Заблокирован</span>
								<span v-if="item.role === 'owner'">Владелец</span>
								<template v-else-if="me.owner">
									<button
										:disabled="busy"
										@click="profile = { id: item.id, name: item.user.name, password: '' }"
									>
										Профиль
									</button>
									<button
										:disabled="busy"
										@click="manage(item.id, item.user.banned ? 'unban' : 'ban')"
									>
										{{ item.user.banned ? 'Разблокировать' : 'Заблокировать' }}
									</button>
									<button
										:disabled="busy"
										@click="manage(item.id, 'revoke')"
									>
										Завершить сеансы
									</button>
									<form
										v-if="profile.id === item.id"
										@submit.prevent="manage(item.id, 'profile')"
									>
										<input
											v-model.trim="profile.name"
											aria-label="Имя сотрудника"
											required
										>
										<input
											v-model="profile.password"
											placeholder="Новый пароль"
											type="password"
											minlength="12"
											autocomplete="new-password"
										>
										<button :disabled="busy">
											Сохранить профиль
										</button>
										<button
											type="button"
											@click="profile = { id: '', name: '', password: '' }"
										>
											Отмена
										</button>
									</form>
									<button
										v-for="r in roles"
										:key="r.id"
										:disabled="busy"
										:aria-pressed="item.role.split(',').includes(r.role)"
										@click="assign(item.id, item.role, r.role)"
									>
										{{ r.role }}
									</button>
								</template>
								<span v-else>{{ item.role === 'member' ? 'Без роли' : item.role }}</span>
							</article>
							<form
								v-if="me.owner && addingUser"
								@submit.prevent="createUser"
							>
								<input
									v-model.trim="person.name"
									aria-label="Имя"
									placeholder="Имя"
									required
									maxlength="100"
								>
								<input
									v-model.trim="person.email"
									aria-label="Email"
									placeholder="Email"
									type="email"
									required
								>
								<input
									v-model="person.password"
									aria-label="Пароль"
									placeholder="Пароль от 12 символов"
									type="password"
									autocomplete="new-password"
									minlength="12"
									maxlength="128"
									required
								>
								<label
									v-for="r in roles"
									:key="r.id"
								><input
									v-model="person.roles"
									type="checkbox"
									:value="r.role"
								> {{ r.role }}</label>
								<button :disabled="busy">
									Добавить пользователя
								</button>
							</form>
						</div>
					</section>
					<p v-if="!tabs.length">
						Для вашей учётной записи пока нет доступных разделов.
					</p>
				</main>
			</div>
		</Splitter>
	</NuxtLayout>
</template>

<style lang="scss" src="./admin.scss"></style>
