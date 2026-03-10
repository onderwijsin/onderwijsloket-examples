import { algolia } from './algolia-client'
import { GeoPoint, GeoSearchOptions } from '../types/geolocation'

/**
 * @fileoverview
 * Demonstrates how to perform a geolocation-based search query on the
 * `programs` index using the Algolia Lite client.
 *
 * It assumes you have access to the user's geolocation so you can display
 * relevant search results based on their location.
 */

/**
 * Example UI state
 */
const query = 'onderwijs'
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
 * Two indexes are queried to retrieve the necessary data:
 *
 * - `programs`: returns programs matching the search query and geolocation
 * - `locations`: returns the location data (including coordinates) associated with those programs
 *
 * Some locations are associated with many programs. In this dataset there are roughly
 * 200 locations for 1,000+ programs.
 *
 * You could choose to include location data directly inside the `programs` index,
 * but that would result in overfetching data.
 *
 * @note
 * Whether you query `locations` and `programs` separately or use a multi-search
 * request depends on the search parameters you need.
 *
 * For example, if you want to filter BOTH locations and programs by radius,
 * but ALSO apply facets on the `programs` index, separate searches make more sense.
 *
 * This allows you to refetch only the `programs` results when facet values change,
 * while keeping the location results unchanged (since they depend only on
 * geolocation and radius).
 *
 * However, if both indexes share the same search parameters, a multi-search
 * request would be more efficient because all data can be retrieved in a single query.
 *
 * The example below demonstrates separate queries, similar to the implementation used at:
 * https://onderwijsloket.com/navigator/opleidingen
 */

interface AlgoliaLocation {
	id: string
	objectID: string
	title: string
	address: string | null
	zip: string | null
	city: string | null
	location_geopoint: GeoPoint | null
	programs: {
		id: string
		educational_institutions: { logo: string | null; title: string }[]
	}[]
}

type EducationalInstitutionType = 'hogeschool' | 'universiteit' | 'mbo'

type ProgramLevelValue =
	| 'mbo'
	| 'bachelor'
	| 'master'
	| 'phd'
	| 'post-graduate'
	| 'preparatory'
	| 'associate'

/**
 * Interface representing the program records returned by Algolia.
 *
 * Additional properties may exist. Use `['*']` in
 * `attributesToRetrieve` if you need the full record.
 */
interface AlgoliaProgram {
	id: string
	objectID: string
	title: string
	path: string
	level: ProgramLevelValue | null
	educational_institutions: {
		id: string
		title: string
		path: string
		logo: string | null
		type: EducationalInstitutionType | null
	}[]
	qualifications: {
		id: string
		path: string
		name: string
	}[]
}

const locationResponse = await algolia.searchForHits<AlgoliaLocation>({
	requests: [
		{
			indexName: 'locations',

			// Locations do not have searchable fields, so the query value is irrelevant
			query: '',

			// Fetch enough locations to display all map markers
			hitsPerPage: 500,

			// The index also contains locations related to other entities.
			// We only care about locations linked to programs.
			filters: 'has_programs:true',

			attributesToRetrieve: [
				'id',
				'location_geopoint', // Coordinates used for map rendering
				'programs', // Program references
				'title',
				'address',
				'city',
				'zip',
			],

			// No highlighting required
			attributesToHighlight: [],

			...geoSearchParams,
		},
	],
})

const locationData = locationResponse.results[0]

console.log(JSON.stringify(locationData, null, 2))

const programResponse = await algolia.searchForHits<AlgoliaProgram>({
	requests: [
		{
			indexName: 'programs',
			query,
			hitsPerPage,
			page,

			// Include facets if needed
			// facets: ['*'],

			// Apply filters if needed
			// filters: 'someProp:"some value"',

			// Retrieve only attributes required by the UI
			attributesToRetrieve: [
				'id',
				'title',
				'path',
				'educational_institutions',
				'qualifications',
				'level',
			],

			attributesToHighlight: [],

			...geoSearchParams,
		},
	],
})

const programData = programResponse.results[0]
const programIds = programData.hits.map((program) => program.id)

console.log(JSON.stringify(programData, null, 2))

/**
 * If additional filters are applied to the programs index,
 * the location results may contain stale entries.
 *
 * For example, a location may still appear in the `locations`
 * results even though none of its programs match the current filters.
 *
 * In that case, you may need to manually filter the location results.
 */

const mapMarkers = locationData.hits
	.filter(
		(location) =>
			location.programs.map((program) => program.id).some((id) => programIds.includes(id)) &&
			// Exclude locations without valid coordinates
			!!location.location_geopoint?.coordinates,
	)
	.map((location) => {
		const addressLine = location.address
			? `${location.address}, ${location.city} ${location.zip}`
			: (location.city ?? undefined)

		return {
			// Include any data you want to display in map markers
			id: location.id,
			title: location.title,
			collection: 'programs',
			coordinates: location.location_geopoint!.coordinates,
			description: addressLine,
			programsCount: location.programs.length,

			// `_rankingInfo` is present because `getRankingInfo` was requested
			distance: location._rankingInfo!.geoDistance, // Distance in meters from the user's location
		}
	})

console.log(JSON.stringify(mapMarkers, null, 2))
