import type { IconName } from '~/modules/svg-icon'
import type { ThemeNames } from '~/config/theme.ts'

export interface ButtonLinkProps {
	/** URL ссылки. */
	href: string
	/** Визуальная вариация. */
	variant?: ButtonLinkVariant
	/** Размер. */
	size?: ButtonLinkSize
	/** Текст ссылки. Если не передан, используется default-слот. */
	text?: string
	/** Иконка слева от текста. */
	iconLeft?: IconName
	/** Иконка справа от текста. */
	iconRight?: IconName
	/** Цветовая тема. */
	theme?: ThemeNames
}

export const buttonLinkVariants = ['dark', 'on-media', 'accent'] as const
export const buttonLinkSizes = ['medium', 'big'] as const

export type ButtonLinkVariant = typeof buttonLinkVariants[number]
export type ButtonLinkSize = typeof buttonLinkSizes[number]
