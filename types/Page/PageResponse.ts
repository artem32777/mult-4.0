export interface PageResponse {
	head: {
		lang: string
		title: string
		description?: string
		robots?: string
		canonical?: string
		image?: string
	}
	sections: PageSection[]
}

export interface PageSection {
	id: string
	name: string
	settings: Record<string, unknown>
	content: Record<string, unknown>
}
