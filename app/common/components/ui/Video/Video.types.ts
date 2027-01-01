export interface VideoProps {
	src: string
	poster?: string
	controls?: boolean
	preload?: 'none' | 'metadata' | 'auto'
}
