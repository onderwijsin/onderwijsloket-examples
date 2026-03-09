import { algolia } from './algolia-client'

/**
 * @fileoverview
 * This code example demonstrates how to perform a geolocation based search query on the 'programs' index using the Algolia Lite client.
 * It assumes you have access to your users geolocation data so you display relevant search results based on their location.
 */

/**
 * Example UI State
 */
const query = 'onderwijs'
const hitsPerPage = 20
const page = 0
const userLocation = {
	lat: 52.3676,
	lng: 4.9041,
}
const radius = 50_000 // 50 kilometers

/**
 * We will not include any facetting in this example for the sake of brevity, but you can of course combine geolocation search with facets as well.
 * For more information on how to use facets, see the @see search-articles-with-facets.ts example.
 */

interface GeoSearchOptions {
	aroundLatLng: string
	// The radius filter is optional: if you don't provide it, Algolia will just sort results based on proximity to the provided location, but there
	// won't be a hard cut-off for results that are further away.
	aroundRadius?: number
	// We need the ranking info to get the distance of each result to the provided location
	getRankingInfo: true
}

/**
 * Construct the geo search params object to use
 */
const geoSearchParams: GeoSearchOptions = {
	aroundLatLng: [userLocation.lat, userLocation.lng].join(','),
	aroundRadius: radius,
	getRankingInfo: true,
}

/**
 * There are two indexes we need to query to get the relevant data:
 * - programs: to get the relevant programs based on the search query and geolocation
 * - locations: to get the location data (including geolocation) of the locations related to the programs
 *
 * Some locations are related to many programs: there are roughly 200 locations for 1.000+ programs.
 *
 * You could choose to only query the programs index and include the location data in the records of the
 * programs index, but you would be overfetching data.
 *
 * @note whether you query locations and programs in seperate queries, or a multisearch query depends on
 * the search params you want to use.
 *
 * For example: if you want to filter BOTH locations and programs by radius, but ALSO want to apply
 * facets on the programs index, then seperate searches would make more sense: this allows you to only
 * refetch the programs when facet values change, and not the locations (since location search results
 * are only relevant based on the geolocation and radius, and not on facet values).
 *
 * However, if you only want to filter by radius and don't have any facetting or other search params that
 * differ between the two indexes, then a multisearch query would be more efficient since you can get all
 * relevant data in a single query.
 *
 * The example below demonstrates how to perform seperate queries, as we do on
 * @link https://onderwijsloket.com/navigator/opleidingen (at the time of writing this example).
 */

/** [lng, lat] tuple */
type Coordinates = [number, number]

interface GeoPoint {
	type: 'Point'
	// GeoJSON specifies coordinates in [longitude, latitude] order
	coordinates: Coordinates
}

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
			// Locations dont have searchable fields, so query value is irrelevant
			query: '',
			// We want to make sure we fetch all locations regardless of hitsPerPage, so we can display
			// a map in our UI with all location markers.
			hitsPerPage: 500,
			// The indexes also contains locations related to other entities than programs. We do not
			// care for these, so we filter them out.
			filters: 'has_programs:true',

			attributesToRetrieve: [
				'id',
				'location_geopoint', // Include coordinates for map rendering
				'programs', // Include programs for referencing
				'title',
				'address',
				'city',
				'zip',
			],

			// We dont need any highlighting
			attributesToHighlight: [],
			// Include geo search params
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

			// Select the attributes you need. We dont need locations!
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
 * Depending on whether you are also applying additional filters to the programs index,
 * you may need to manually filter the locationData array.
 *
 * It can contain stale location data: eg locations that no longer have an associated program
 * in the programData array due to filters applied
 */

const mapMarkers = locationData.hits
	.filter(
		(location) =>
			location.programs.map((program) => program.id).some((id) => programIds.includes(id)) &&
			// Also filter locations without valid coordinates, since we cannot render them in a map
			!!location.location_geopoint?.coordinates,
	)
	.map((location) => {
		const addressLine = location.address
			? `${location.address}, ${location.city} ${location.zip}`
			: (location.city ?? undefined)

		return {
			// Include any data you want to display in your map markers!
			id: location.id,
			title: location.title,
			collection: 'programs',
			coordinates: location.location_geopoint!.coordinates,
			description: addressLine,
			programsCount: location.programs.length,
			// We know _rankingInfo is present, since we requested it
			distance: location._rankingInfo!.geoDistance, // Distance of items to users location in meters
		}
	})

console.log(JSON.stringify(mapMarkers, null, 2))
