import { algolia } from './algolia-client'

// Search the `faqs` index for the query 'salaris'
const query = 'salaris'

/**
 * Perform a search request
 *
 * searchForHits is an alias for the search method,
 * with stricter type castings.
 */
const result = await algolia.searchForHits({
	requests: [
		{
			indexName: 'faqs',
			query,
		},
	],
})

const hits = result.results[0]?.hits

console.log(JSON.stringify(hits, null, 2))

/**
 * Note: if we would have imported the full Algolia client,
 * we could have used the following code to search a single index.
 *
 * The searchSingleIndex method is not available in the lite client.
 */
// const response = await algolia.searchSingleIndex({ indexName: 'faqs', searchParams: { query } });
