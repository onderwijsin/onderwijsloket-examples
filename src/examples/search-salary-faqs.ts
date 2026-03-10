import { algolia } from './algolia-client'

// Search the `faqs` index for the query "salaris"
const query = 'salaris'

/**
 * Perform a search request.
 *
 * `searchForHits` is an alias for the `search` method,
 * but provides stricter type inference for returned hits.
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
 * Note:
 * If the full Algolia client were used instead of the Lite client,
 * the following method could be used to search a single index.
 *
 * The `searchSingleIndex` method is not available in the Lite client.
 */
// const response = await algolia.searchSingleIndex({
// 	indexName: 'faqs',
// 	searchParams: { query },
// })
