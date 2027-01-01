import type { Row } from './dump'
import { entrySchemas, type Data } from '../../shared/site'

export function legacyMenu(read: (name: string) => Row[]) {
	const pages = read('pages').filter(r => r.site_id === '1' && r.active === '1')
	const home = pages.find(r => !r.slug)
	const blocks = read('page_components').filter(r => r.page_id === home?.id && r.active === '1')
		.map(r => ({ id: r.id, type: r.component?.split('\\').at(-1), content: JSON.parse(r.data || '{}').content ?? {} }))
	const menu = blocks.find(b => b.type === 'Header')?.content.menu
	const desktop = menu?.desktop?.id
	const mobile = menu?.mobile?.id ?? desktop
	const items = read('menu_items').filter(r => r.active === '1').sort((a, b) => Number(a.priority) - Number(b.priority))
	const anchors: Record<string, string> = { SearchPanel: 'poisk', SelectorFrame: 'visual', VirtualTour: 'virtualnaia-progulka' }
	function branch(menuId: string, parent: string, device: string, depth: number): Data<'menu'>[] {
		const result: Data<'menu'>[] = []
		for (const item of items.filter(r => r.menu_id === menuId && r.parent_id === parent)) {
			const target = pages.find(r => r.id === item.page_id)
			const block = blocks.find(b => b.id === item.page_component_id)
			const anchor = block?.content.alias || anchors[block?.type || '']
			let href = item.link || (target ? '/' + target.slug + (anchor ? '#' + anchor : '') : '')
			if (item.title === 'О компании' && href === '/news-list') href = '/about'
			if (item.title === 'Как купить' && href === '/policy') href = '/#how-buy'
			const value = entrySchemas.menu.safeParse({
				label: item.title?.replace(/<[^>]*>/g, ' ').trim(), href, device, marked: item.marked === '1',
				children: depth < 3 ? branch(menuId, item.id, 'all', depth + 1) : [],
			})
			if (value.success) result.push(value.data)
		}
		return result
	}
	return desktop === mobile
		? branch(String(desktop), '0', 'all', 1)
		: [...branch(String(desktop), '0', 'desktop', 1), ...branch(String(mobile), '0', 'mobile', 1)]
}
