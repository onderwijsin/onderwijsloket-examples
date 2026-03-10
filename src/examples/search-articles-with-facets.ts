import { algolia } from './algolia-client'

/**
 * @fileoverview
 * Demonstrates how to fetch all available facets for a given Algolia index
 * and perform a search query with selected facets.
 *
 * The example also includes a helper for generating a filter string
 * based on the currently selected facets.
 */

type AlgoliaFacetList = Record<string, Record<string, number>>

/**
 * Fetch all facets for a given Algolia index.
 *
 * @param indexName - Name of the Algolia index
 * @returns Complete list of facets, or `null` if none are found
 */
async function fetchAllFacetsForIndex<T>(indexName: string): Promise<AlgoliaFacetList | null> {
	const response = await algolia.searchForHits<T>({
		requests: [
			{
				indexName,
				facets: ['*'],
				hitsPerPage: 0, // We do not need actual hits
				maxValuesPerFacet: 5000, // Adjust if your dataset contains many facet values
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
 * Create example UI state variables.
 *
 * - `facetState`: object where keys are facet names and values are arrays
 *   of selected facet values
 * - `query`: the current search query string
 * - `hitsPerPage`: number of results per page
 *
 * In a real application you would likely use a state management solution
 * (such as React's `useState` or `useReducer`) to manage this state
 * and trigger re-renders when it changes.
 */
const facetState = facetKeys.reduce(
	(acc, key) => {
		acc[key] = []
		return acc
	},
	{} as Record<string, string[]>,
)

// Manually update facetState for demonstration purposes
facetState['qualifications.name'] = ['Onderwijsassistent']

const query = 'onderwijs'
const MAX_PAGE_SIZE = 500
const hitsPerPage = 20

/**
 * Generate a filter string based on the selected facets.
 *
 * @returns Algolia filter string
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

			// Retrieve only the fields required for the UI
			attributesToRetrieve: ['id', 'title', 'qualifications.name'],

			// Generate snippets from body content
			attributesToSnippet: ['bodyString:50'],

			// Highlight matching text in the title
			attributesToHighlight: ['title'],
		},
	],
})

const hits = response.results[0]?.hits

console.log(JSON.stringify(hits, null, 2))
