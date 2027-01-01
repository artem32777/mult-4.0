import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import Gallery from '../Gallery.vue'

const meta = {
	title: 'Проект/Галерея',
	component: Gallery,
	args: {
		title: 'Жилой комплекс «Берёзка»',
		images: ['/images/main-screen-01.jpg', '/images/main-screen-02.jpg', '/images/tour-bg-v1.jpg'],
	},
} satisfies Meta<typeof Gallery>

export default meta

export const Default: StoryObj<typeof meta> = {
	play: async ({ canvas, userEvent, args }) => {
		const image = canvas.getByRole('img', { name: args.title })
		await expect(image).toHaveAttribute('src', args.images[0])
		await userEvent.click(canvas.getByRole('button', { name: 'Предыдущее фото' }))
		await expect(image).toHaveAttribute('src', args.images.at(-1))
		await userEvent.click(canvas.getByRole('button', { name: 'Следующее фото' }))
		await expect(image).toHaveAttribute('src', args.images[0])
	},
}
