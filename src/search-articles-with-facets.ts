import { algolia } from './algolia-client'

/**
 * @fileoverview
 * This code example demonstrates how to fetch all available facets for a given Algolia index and perform a search query with selected facets.
 * It also includes an example of how to generate a filter string based on the selected facets.
 */

type AlgoliaFacetList = Record<string, Record<string, number>>

/**
 * Fetch all facets for a given Algolia index.
 * @param indexName - Name of the Algolia index
 * @returns Complete list of facets or null if none found
 */
async function fetchAllFacetsForIndex<T>(indexName: string): Promise<AlgoliaFacetList | null> {
	const response = await algolia.searchForHits<T>({
		requests: [
			{
				indexName,
				facets: ['*'],
				hitsPerPage: 0, // We don't need actual hits
				maxValuesPerFacet: 5000, // We might need to adjust this based on expected facet values
			},
		],
	})

	const data = response.results[0]

	if (!data || !data.facets) return null
	return data.facets satisfies AlgoliaFacetList
}

const facetData = await fetchAllFacetsForIndex('articles')
const facetKeys = Object.keys(facetData ?? {})

console.log(JSON.stringify(facetData, null, 2))
console.log(JSON.stringify(facetKeys, null, 2))

/**
 * Create (reactive) variables for your UI to interaction with. These are:
 * - facetState: an object where keys are facet names and values are arrays of selected facet values
 * - query: the current search query string
 * - hitsPerPage: the number of results to show per page
 *
 * In a real application, you would likely use a state management solution (like React's useState or useReducer) to manage these variables and trigger re-renders when they change.
 */
const facetState = facetKeys.reduce(
	(acc, key) => {
		acc[key] = []
		return acc
	},
	{} as Record<string, string[]>,
)

// Manually update facetState for the sake of this example
facetState['qualifications.name'] = ['Onderwijsassistent']

const query = 'onderwijs'
const MAX_PAGE_SIZE = 500
const hitsPerPage = 20

/**
 * Generate the current filter string based on selected facets
 * @returns Filter string for Algolia queries
 */
const getCurrentFilter = () => {
	const filters: string[] = []
	facetKeys.forEach((key) => {
		const selectedValues = facetState[key]
		if (selectedValues.length > 0) {
			filters.push(...selectedValues.map((value) => `${key}:"${value}"`))
		}
	})
	return filters.join(' AND ')
}

const response = await algolia.searchForHits({
	requests: [
		{
			indexName: 'articles',
			query,
			hitsPerPage: hitsPerPage > MAX_PAGE_SIZE ? MAX_PAGE_SIZE : hitsPerPage,
			facets: ['*'],
			filters: getCurrentFilter(),
			attributesToRetrieve: ['id', 'title', 'qualifications.name'], // Only retrieve necessary fields
			attributesToSnippet: ['bodyString:50'], // Take 50 words from bodyString for highlight snippets
			attributesToHighlight: ['title'], // Highlight title in the results
		},
	],
})

const hits = response.results[0]?.hits

console.log(JSON.stringify(hits, null, 2))
