export const clean = (value = '') =>
	value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

export function articleText(value = '') {
	return value.replace(/\s+/g, ' ')
		.replace(/<li\b[^>]*>/gi, '\n• ')
		.replace(/<br\b[^>]*>/gi, '\n')
		.replace(/<\/(?:p|ul)\s*>/gi, '\n\n')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
		.replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}
