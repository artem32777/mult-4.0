import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect, within } from 'storybook/test'
import banks from '~~/server/mocks/banks.json'
import MortgageCalculator from '../MortgageCalculator.vue'

const meta = {
	title: 'Проект/Ипотечный калькулятор',
	component: MortgageCalculator,
	args: { banks },
} satisfies Meta<typeof MortgageCalculator>

export default meta

export const Default: StoryObj<typeof meta> = {
	play: async ({ canvas, userEvent }) => {
		const heading = canvas.getByRole('heading', { name: 'Подходят 4 предложения банков из 6' })
		await expect(canvas.getByText('3 699 000 ₽')).toBeVisible()
		await expect(canvas.getByText('19 089 ₽/мес.')).toBeVisible()
		const term = within(canvas.getByRole('group', { name: 'Срок ипотеки' })).getByRole('slider')
		term.focus()
		await userEvent.keyboard('{End}')
		await expect(heading).toHaveTextContent('Подходит 1 предложение банков из 6')
		const deposit = within(canvas.getByRole('group', { name: 'Первый взнос' })).getByRole('slider')
		deposit.focus()
		await userEvent.keyboard('{End}')
		await expect(heading).toHaveTextContent('Нет подходящих предложений')
	},
}
