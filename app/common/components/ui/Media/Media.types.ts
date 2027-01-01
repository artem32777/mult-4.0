import type { PictureProps } from '../Picture/Picture.types'
import type { VideoProps } from '../Video/Video.types'

export type MediaProps
	= | (PictureProps & { type?: 'picture' })
		| (VideoProps & { type: 'video', alt?: never })
