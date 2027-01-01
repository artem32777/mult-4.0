import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import home from '~~/server/mocks/home.json'
import HomeFlats from '../HomeFlats.vue'

const meta = {
	title: 'Проект/Подборка квартир',
	component: HomeFlats,
	args: { title: 'Варианты квартир', items: home.flats },
} satisfies Meta<typeof HomeFlats>

export default meta

export const Default: StoryObj<typeof meta> = {
	play: async ({ canvas, userEvent }) => {
		const flat = home.flats[0]!
		const plan = canvas.getByRole('img', { name: flat.title })
		const toggle = canvas.getByRole('button', { name: 'Сменить вид планировки ' + flat.title })
		await userEvent.click(toggle)
		await expect(plan).toHaveAttribute('src', flat.images[1])
		await userEvent.click(toggle)
		await expect(plan).toHaveAttribute('src', flat.images[0])
	},
}
