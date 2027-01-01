export const progress = {
	cameras: [1, 2, 3].map(id => ({ title: 'Камера ' + id, image: '/images/progress-online-0' + id + '.jpg' })),
	albums: Array.from({ length: 9 }, (_, i) => ({
		title: ['Сентябрь', 'Август', 'Июль', 'Июнь', 'Май', 'Апрель', 'Март', 'Февраль', 'Январь'][i]!,
		year: i < 6 ? '2026' : '2025',
		building: 'Корпус ' + (1 + i % 2),
		photos: [0, 1, 2].map(offset => '/images/progress-album-0' + (1 + (i + offset) % 9) + '.jpg'),
	})),
}
