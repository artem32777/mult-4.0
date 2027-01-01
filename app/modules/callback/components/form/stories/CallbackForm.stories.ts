import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import CallbackForm from '../CallbackForm.vue'

const meta = {
	title: 'Проект/Заказать звонок',
	component: CallbackForm,
} satisfies Meta<typeof CallbackForm>

export default meta

export const Default: StoryObj<typeof meta> = {
	play: async ({ canvas, userEvent }) => {
		const submit = canvas.getByRole('button', { name: 'Отправить' })
		await userEvent.click(submit)
		await expect(await canvas.findByText('Введите имя')).toBeVisible()
		await expect(await canvas.findByText('Введите номер телефона')).toBeVisible()
		const [name, phone] = canvas.getAllByRole('textbox')
		await userEvent.type(name!, 'Иван')
		await userEvent.type(phone!, '9990000000')
		await userEvent.click(submit)
		await expect(await canvas.findByText('Заявка отправлена')).toBeVisible()
		await userEvent.click(canvas.getByRole('button', { name: 'Понятно' }))
	},
}
