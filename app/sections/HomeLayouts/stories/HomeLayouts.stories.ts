import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import home from '~~/server/mocks/home.json'
import HomeLayouts from '../HomeLayouts.vue'

const meta = {
	title: 'Проект/Планировки квартир',
	component: HomeLayouts,
	args: { text: home.layoutsText, items: home.layouts },
	parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof HomeLayouts>

export default meta

export const Default: StoryObj<typeof meta> = {
	play: async ({ canvas, userEvent }) => {
		const flat = home.layouts[0]!
		const first = within(canvas.getByRole('group', { name: flat.title }))
		const second = within(canvas.getByRole('group', { name: home.layouts[1]!.title }))
		await expect(first.queryByRole('status', { name: 'Загрузка тура' })
			?? first.queryByRole('button', { name: 'Загрузить тур повторно' })
			?? first.getByTitle('Тур по квартире · ' + flat.title)).toBeVisible()
		await userEvent.click(first.getByRole('button', { name: 'Предыдущий слайд' }))
		await expect(first.queryByRole('status', { name: 'Загрузка тура' })).toBeNull()
		await expect(first.getByRole('img', { name: flat.title })).toHaveAttribute('src', flat.images[1])
		await expect(second.getByRole('button', { name: 'Слайд 1' })).toHaveAttribute('aria-current', 'true')
		await userEvent.click(first.getByRole('button', { name: 'На весь экран' }))
		const dialog = canvas.getByRole('dialog', { name: flat.title })
		await userEvent.click(within(dialog).getByRole('button', { name: 'Следующая планировка' }))
		await expect(within(dialog).getByRole('img', { name: flat.title })).toHaveAttribute('src', flat.images[0])
		await userEvent.keyboard('{Escape}')
		await userEvent.click(first.getByRole('button', { name: 'Слайд 1' }))
		const show = canvas.queryByRole('button', { name: 'Показать все планировки' })
		if (show) {
			await userEvent.click(show)
			await expect(canvas.getByRole('heading', { name: home.layouts[2]!.title })).toBeVisible()
			await userEvent.click(canvas.getByRole('button', { name: 'Скрыть все планировки' }))
		}
	},
}
