/** [lng, lat] tuple */
export type Coordinates = [number, number]

export interface GeoPoint {
	type: 'Point'
	// GeoJSON specifies coordinates in [longitude, latitude] order
	coordinates: Coordinates
}

export interface GeoPolygon {
	type: 'Polygon'
	coordinates: Coordinates[][]
}

export interface GeoMultiPoint {
	type: 'MultiPoint'
	coordinates: Coordinates[]
}

export interface GeoSearchOptions {
	aroundLatLng: string
	// The radius filter is optional: if you don't provide it, Algolia will just sort results based on proximity to the provided location, but there
	// won't be a hard cut-off for results that are further away.
	aroundRadius?: number
	// We need the ranking info to get the distance of each result to the provided location
	getRankingInfo: true
}
