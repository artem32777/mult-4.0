import { plans } from './plans'

export const flatExamples = Array.from({ length: 72 }, (_, index) => {
	const plan = plans[index % plans.length]!
	const floor = 1 + Math.floor(index / 8)
	const buildingId = 1 + Math.floor(index / 4) % 2
	return {
		...plan,
		id: String(101 + index),
		floor,
		buildingId,
		title: plan.rooms ? plan.rooms + '-комнатная квартира' : 'Студия',
		price: Math.round(plan.area * 85000) + floor * 12000 + (buildingId - 1) * 40000,
	}
})
