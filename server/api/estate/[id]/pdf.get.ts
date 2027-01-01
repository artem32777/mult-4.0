import { createError, defineEventHandler, getValidatedRouterParams, setResponseHeaders } from 'h3'
import { eq } from 'drizzle-orm'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import sharp from 'sharp'
import PdfPrinter from 'pdfmake'
import fonts from 'pdfmake/build/vfs_fonts.js'
import { offers } from '../../../modules/estate'
import { db } from '../../../database'
import { media } from '../../../database/content'
import { siteData } from '../../../modules/site'

const printer = new PdfPrinter({
	Roboto: {
		normal: Buffer.from(fonts['Roboto-Regular.ttf']!, 'base64'),
		bold: Buffer.from(fonts['Roboto-Medium.ttf']!, 'base64'),
	},
})
export default defineEventHandler(async (event) => {
	const { id } = await getValidatedRouterParams(event, z.object({ id: z.string().regex(/^[\w-]{1,90}$/) }).parse)
	const [unit] = await offers({ ids: [id], type: 'all' })
	if (!unit) throw createError({ statusCode: 404 })
	const { header } = await siteData()
	let plan: Buffer | undefined
	if (unit.image.startsWith('/api/media/')) {
		const [row] = await db
			.select({ data: media.data })
			.from(media)
			.where(eq(media.id, unit.image.slice(11)))
		plan = row?.data
	} else if (/^\/images\/[\w/-]+\.(?:png|jpg|webp|jpeg)$/i.test(unit.image)) {
		for (const root of ['public', '.output/public']) {
			plan = await readFile(resolve(root, unit.image.slice(1))).catch(() => undefined)
			if (plan) break
		}
	}
	const image = plan
		? await sharp(plan)
				.resize({ width: 1400, height: 1000, fit: 'inside' })
				.flatten({ background: 'white' })
				.jpeg()
				.toBuffer()
		: null
	const pdf = printer.createPdfKitDocument({
		pageSize: 'A4',
		pageMargins: [42, 48, 42, 60],
		defaultStyle: { font: 'Roboto', fontSize: 12, color: '#17354a' },
		footer: { text: header.phone, margin: [42, 12, 42, 0], fontSize: 12 },
		content: [
			{ text: unit.complex, fontSize: 15, color: '#286852', bold: true },
			{ text: unit.title + ' № ' + (unit.number || id), fontSize: 24, bold: true, margin: [0, 12, 0, 8] },
			{
				text: [unit.building, unit.section ? 'Секция ' + unit.section : '', 'Этаж ' + unit.floor]
					.filter(Boolean)
					.join('   ·   '),
			},
			{
				columns: [
					{ text: unit.area.toLocaleString('ru-RU') + ' м²' },
					{ text: unit.price.toLocaleString('ru-RU') + ' ₽', alignment: 'right' },
				],
				bold: true,
				fontSize: 22,
				margin: [0, 22, 0, 20],
			},
			...(image
				? [
						{
							image: 'data:image/jpeg;base64,' + image.toString('base64'),
							fit: [500, 350] as [number, number],
							alignment: 'center' as const,
						},
					]
				: []),
			{ text: unit.features.join('  ·  ').slice(0, 320), margin: [0, 20, 0, 8] },
			{
				text:
					'Сформировано ' + new Date().toLocaleDateString('ru-RU') + '. Уточняйте стоимость и наличие в отделе продаж.',
				fontSize: 10,
				color: '#587080',
			},
		],
	})
	const chunks: Buffer[] = []
	const result = new Promise<Buffer>((resolve, reject) => {
		pdf.on('data', (chunk) => chunks.push(chunk))
		pdf.on('end', () => resolve(Buffer.concat(chunks)))
		pdf.on('error', reject)
	})
	pdf.end()
	setResponseHeaders(event, {
		'Content-Type': 'application/pdf',
		'Content-Disposition': 'attachment; filename="offer-' + id + '.pdf"',
	})
	return result
})
