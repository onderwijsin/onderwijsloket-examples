import { algolia } from './algolia-client'
import { GeoPoint, GeoPolygon, GeoMultiPoint, GeoSearchOptions } from '../types/geolocation'

/**
 * @fileoverview
 * Demonstrates how to perform a geolocation-based search query on the
 * `regional_education_desks` index using the Algolia Lite client.
 *
 * The query retrieves all regional education desks whose **area of operation**
 * intersects with the user's search radius.
 *
 * Regional education desks differ from programs, educational institutions,
 * and locations, which are associated with a specific geographic point.
 * Instead, each desk operates within a geographic **area**.
 *
 * Algolia does not provide a native way to determine whether two polygons
 * (the search radius and the area of operation) intersect, or to calculate
 * the distance between them. To approximate this behavior, each record in
 * the index contains a coordinate grid representing the area of operation.
 *
 * This makes it possible for Algolia to calculate distances between the
 * user's location and the grid points within the area.
 *
 * The grid is stored in the `_geoloc` property, which Algolia automatically
 * uses for geo-based queries. More detailed geographic information about the
 * area of operation is stored in the `area` property.
 *
 * See the `AlgoliaRegionalEducationDesk` interface below for more details.
 *
 * This example closely mirrors the production implementation used at:
 * https://onderwijsloket.com/navigator/regioloketten
 *
 * It assumes you have access to the user's geolocation so you can display
 * relevant search results based on their location.
 */

/**
 * Example UI state
 */
const query = ''
const hitsPerPage = 20
const page = 0

const userLocation = {
	lat: 52.3676,
	lng: 4.9041,
}

const radius = 50_000 // 50 km

/**
 * For brevity, this example does not include faceting.
 *
 * You can combine geolocation queries with facets if needed.
 * See `search-articles-with-facets.ts` for an example.
 */

/**
 * Construct the geo search parameters
 */
const geoSearchParams: GeoSearchOptions = {
	aroundLatLng: [userLocation.lat, userLocation.lng].join(','),
	aroundRadius: radius,
	getRankingInfo: true,
}

/**
 * Interface representing the Regional Education Desk records
 * returned by Algolia.
 *
 * Additional properties may exist. Use `['*']` in
 * `attributesToRetrieve` if you need the full record.
 */
interface AlgoliaRegionalEducationDesk {
	id: string
	objectID: string
	title: string

	sectors: {
		id: string
		title: string
		slug: string
	}[]

	logo: string | null
	email: string | null
	phone: string | null
	path: string
	regions: string[]

	/**
	 * The geographic area in which the regional education desk operates.
	 * This can be `null` if no area has been defined.
	 */
	area: {
		/** Unique identifier of the area of operation */
		id: string

		/** Title of the area of operation */
		title: string | null

		/**
		 * Geographic center (centroid) of the area.
		 * Useful for placing a map marker.
		 */
		area_center: GeoPoint

		/**
		 * Outer boundary of the area of operation.
		 * Represented as a polygon.
		 */
		area_bounds: GeoPolygon

		/**
		 * Coordinate grid representing the interior of the area.
		 *
		 * Each coordinate represents a point inside the region.
		 * Grid density depends on the size of the area
		 * (larger areas typically have lower density).
		 */
		area_inner: GeoMultiPoint
	} | null
}

const regionalEducationDesksResponse = await algolia.searchForHits<AlgoliaRegionalEducationDesk>({
	requests: [
		{
			indexName: 'regional_education_desks',
			query,
			hitsPerPage,
			page,

			// Include facets if needed
			// facets: ['*'],

			// Apply filters if needed
			// filters: 'someProp:"some value"',

			// Retrieve only the attributes required by the UI
			attributesToRetrieve: [
				'title',
				'regions',
				'sectors',
				'email',
				'logo',
				'phone',
				'path',
				'area',
			],

			attributesToHighlight: [],

			...geoSearchParams,
		},
	],
})

const data = regionalEducationDesksResponse.results[0]

console.log(JSON.stringify(data, null, 2))
