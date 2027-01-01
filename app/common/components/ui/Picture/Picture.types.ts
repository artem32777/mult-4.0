import type { ImgProps } from '../Img/Img.vue'

export interface PictureSrcSetItem {
	/** URL изображения для данного media-условия. */
	src: string
	/** Тип media-условия: `min-width` или `max-width`. */
	type: 'min' | 'max'
	/** Пороговая ширина viewport в пикселях */
	width: number
}

export interface PictureProps extends ImgProps {
	/** Массив данных для `<source>`. */
	srcSet?: PictureSrcSetItem[]
}
