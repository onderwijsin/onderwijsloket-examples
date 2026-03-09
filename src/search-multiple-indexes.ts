import { algolia } from './algolia-client'
import type { SearchParams } from 'algoliasearch'

/**
 * @fileoverview
 * This code example demonstrates how to query multiple Algolia indexes in a single search request using the Algolia Lite client.
 * It also includes an example of how to handle the response when searching multiple indexes.
 */

/**
 * Indexes to search. The order of the indexes in this array determines
 * the order of the results returned by Algolia.
 */
const INDEXES = [
	'articles',
	'faqs',
	'programs',
	'regional_education_desks',
	'podcast_episodes',
	'testimonials',
	'videos',
] as const

type IndexName = (typeof INDEXES)[number]

/**
 * Define search parameters per index.
 * These can include attributes to retrieve, highlighting, snippets,
 * and the number of hits per page.
 */
const indexSearchConfig: Record<IndexName, Partial<SearchParams>> = {
	articles: {
		hitsPerPage: 3,
		attributesToRetrieve: [
			'id',
			'title',
			'path',
			'description',
			'authors',
			'topics',
			'date_updated',
			'date_created',
		],
		attributesToSnippet: ['bodyString:25'],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
	faqs: {
		hitsPerPage: 5,
		attributesToRetrieve: ['id', 'question'],
		attributesToSnippet: ['bodyString:20'],
		attributesToHighlight: ['question', 'bodyString'],
		getRankingInfo: false,
	},
	videos: {
		hitsPerPage: 3,
		attributesToRetrieve: [
			'id',
			'title',
			'path',
			'video',
			'duration',
			'publication_date',
			'profiles',
		],
		attributesToSnippet: ['transcript_string:50'],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
	testimonials: {
		hitsPerPage: 3,
		attributesToRetrieve: [
			'id',
			'title',
			'path',
			'description',
			'profiles',
			'topics',
			'publication_date',
		],
		attributesToSnippet: ['bodyString:50'],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
	podcast_episodes: {
		hitsPerPage: 3,
		attributesToRetrieve: [
			'id',
			'title',
			'path',
			'show',
			'duration',
			'publication_date',
			'hosts',
		],
		attributesToSnippet: ['transcript_string:50'],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
	programs: {
		hitsPerPage: 5,
		attributesToRetrieve: ['id', 'title', 'path', 'logo', 'qualifications', 'roles'],
		attributesToSnippet: [],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
	regional_education_desks: {
		hitsPerPage: 3,
		attributesToRetrieve: ['id', 'title', 'path', 'logo', 'sectors', 'regions'],
		attributesToSnippet: [],
		attributesToHighlight: ['title'],
		getRankingInfo: false,
	},
}

function getIndexSearchConfig(index: IndexName): Partial<SearchParams> {
	return indexSearchConfig[index] || {}
}

/**
 * Example UI state
 */
const selectedIndexes = [...INDEXES]
const query = 'onderwijs'

/**
 * Execute a multi-index search request.
 */
const { results } = await algolia.searchForHits({
	requests: selectedIndexes.map((index) => ({
		...getIndexSearchConfig(index),
		indexName: index,
		query,
	})),
})

console.log(JSON.stringify(results, null, 2))

/**
 * Get the total number of hits for each index, useful for displaying the number of results per index in your UI.
 */

const countByIndex = Object.fromEntries(
	results.map((result, idx) => [selectedIndexes[idx], result.nbHits]),
)

console.log(JSON.stringify(countByIndex, null, 2))
