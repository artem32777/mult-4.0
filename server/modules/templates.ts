import { pageMocks } from '../mocks/pages'
import type { PageSection } from '../../types/Page/PageResponse'

export const dynamicFields: Record<string, string[]> = {
	ApartmentCollections: ['flats', 'typicalFlats'],
	Header: ['menuItems', 'phone', 'logoSrc'], Footer: ['copyright', 'disclaimer', 'logo'], NewsPreview: ['posts'], Offices: ['offices', 'officePoints', 'socials'], Documents: ['documents'], Purchase: ['banks'], Finishes: ['finishes'],
}
export function localSection(section: PageSection) {
	const content = Object.fromEntries(Object.entries(section.content).filter(([key]) => !dynamicFields[section.name]?.includes(key)))
	return { ...section, content }
}
export const templates = Object.values(pageMocks).flatMap(page => page.sections.map(localSection))
export const uniqueTemplates = [...new Map(templates.map(item => [item.name, item])).values()]

// Block props are spread on Vue components. Allow only the fields of the known block type.
function matches(value: unknown, sample: unknown): boolean {
	if (Array.isArray(sample)) return Array.isArray(value) && value.length <= 300 && value.every(item => sample.some(v => matches(item, v)))
	if (sample && typeof sample === 'object') {
		if (!value || typeof value !== 'object' || Array.isArray(value)) return false
		const fields = Object.entries(sample)
		return Object.keys(value).length === fields.length && fields.every(([key, v]) => Object.hasOwn(value, key) && matches(Reflect.get(value, key), v))
	}
	if (typeof value === 'string' && (/^(?:javascript|vbscript|data):/i.test([...value].filter(c => c.charCodeAt(0) > 32).join('')) || value.length > 100000)) return false
	return typeof value === typeof sample
}
export function validSection(section: PageSection) {
	return templates.some(t => t.name === section.name && matches(section.content, t.content) && matches(section.settings, t.settings))
}
