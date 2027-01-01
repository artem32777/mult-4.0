import { db } from '../database'
import { buildings, flats, complexes, estateSections, floors, completions, unitGroups, unitTypes, unitStatuses, unitFeatures, feedSettings } from '../database/site'

export async function estateCatalog() {
	const [houses, units, projects, sections, levels, groups, types, states, features, dates, feeds] = await Promise.all([
		db.select().from(buildings).orderBy(buildings.id),
		db.select().from(flats).orderBy(flats.buildingId, flats.floor, flats.id),
		db.select().from(complexes).orderBy(complexes.title),
		db.select().from(estateSections).orderBy(estateSections.buildingId, estateSections.title),
		db.select().from(floors).orderBy(floors.buildingId, floors.number),
		db.select().from(unitGroups).orderBy(unitGroups.id),
		db.select().from(unitTypes).orderBy(unitTypes.id),
		db.select().from(unitStatuses).orderBy(unitStatuses.id),
		db.select().from(unitFeatures).orderBy(unitFeatures.id),
		db.select().from(completions).orderBy(completions.eventDate),
		db.select().from(feedSettings).orderBy(feedSettings.id),
	])
	return { feedSettings: feeds, unitGroups: groups, unitTypes: types, unitStatuses: states, unitFeatures: features, complexes: projects, estateSections: sections, floors: levels, completions: dates, buildings: houses, flats: units.map(({ cover: _, ...flat }) => flat) }
}
