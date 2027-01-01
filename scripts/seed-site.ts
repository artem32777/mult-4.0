import { db, pool } from '../server/database'
import { entries, flats, buildings } from '../server/database/site'
import { pageMocks } from '../server/mocks/pages'
import { flatExamples } from '../server/mocks/flats'
import { progress } from '../server/mocks/progress'
import home from '../server/mocks/home.json'
import banks from '../server/mocks/banks.json'
import footer from '../server/mocks/footer.json'
import { entrySchemas, type Kind, flatSchema } from '../shared/site'
import { localSection, validSection } from '../server/modules/templates'

const header = pageMocks['/']!.sections[0]!.content
const collections: Record<Kind, unknown[]> = {
	flatBlocks: home.flats.map((flat, i) => ({ ...flat, typical: i < 3, planoplan: flat.planoplan ?? '' })),
	lenders: [], progressGroups: [], finishGroups: [], documentGroups: [], documentCategories: [], forms: [], visual: [], translations: [],
	...progress, banks, finishes: home.finishes, socials: home.socials,
	offices: home.offices.map((o, i) => ({ ...o, coords: home.officePoints.split('~')[i] ?? '' })),
	documents: home.documents.flatMap(g => g.items.map(item => ({ ...item, group: g.title }))),
	menu: header.menuItems as unknown[],
	settings: [{ ...footer, phone: header.phone, logoSrc: header.logoSrc }],
	pages: Object.entries(pageMocks).map(([path, page]) => ({ path, head: page.head, sections: page.sections.map(localSection) })),
}
try {
	await db.transaction(async (tx) => {
		if (!(await tx.select({ id: entries.id }).from(entries).limit(1)).length) {
			for (const kind of Object.keys(collections) as Kind[]) {
				const rows = collections[kind].map((item, position) => {
					const data = entrySchemas[kind].parse(item)
					if ('sections' in data && !data.sections.every(validSection)) throw new Error('Invalid template ' + data.path)
					return { kind, position, data, key: 'path' in data ? data.path : kind === 'settings' ? 'site' : null }
				})
				if (rows.length) await tx.insert(entries).values(rows)
			}
		}
		if (!(await tx.select({ id: buildings.id }).from(buildings).limit(1)).length) {
			await tx.insert(buildings).values([1, 2].map(id => ({ id, title: 'Корпус ' + id, complex: 'Берёзка' })))
			await tx.insert(flats).values(flatExamples.map(f => flatSchema.parse({ ...f, section: '', status: 'available' })))
		}
	})
	console.log('Site initialized')
} finally {
	await pool.end()
}
