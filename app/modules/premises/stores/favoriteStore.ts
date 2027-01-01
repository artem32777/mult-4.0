import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useCookie, useNuxtApp } from '#imports'

export const useFavoriteStore = defineStore('favorite', () => {
	const saved = useCookie<string[]>('favorites', { maxAge: 31536000 })
	const favoriteSet = ref(new Set<string>(Array.isArray(saved.value) ? saved.value : []))
	watch(favoriteSet, ids => {
		saved.value = [...ids]
	}, { deep: true })

	const { $toast } = useNuxtApp()

	function addToFavorite(id: string | number) {
		favoriteSet.value.add(String(id))
		$toast.favorite('add')
	}

	function removeFromFavorite(id: string | number) {
		favoriteSet.value.delete(String(id))
		$toast.favorite('remove')
	}

	return {
		favoriteSet,
		addToFavorite,
		removeFromFavorite,
	}
})
