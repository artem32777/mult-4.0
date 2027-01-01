import sharp from 'sharp'
import { createError } from 'h3'

export function handleMediaConflict(error: unknown): never {
	const cause = error instanceof Error ? error.cause as { code?: string } | undefined : undefined
	if (cause?.code === '23503' || cause?.code === '23001') throw createError({ statusCode: 409 })
	throw error
}

export async function optimizeImage(input: Buffer, name: string) {
	const image = sharp(input, { limitInputPixels: 40000000, failOn: 'warning' })
	const { format } = await image.metadata()
	if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported image')
	const { data, info } = await image.rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
		.webp({ quality: 85 }).toBuffer({ resolveWithObject: true })
	return { data, size: data.length, name, width: info.width, height: info.height }
}
